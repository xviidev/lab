import { CanvasSink, type WrappedCanvas } from "mediabunny";
import { MediaPool, type ReelVideoFrame } from "./media-pool";
import { FrameCursor } from "@evetry/core/video/frame-cursor";
import { clipVideoTime, type ReelProject } from "@evetry/core/reel-document";
import { previewStreams } from "./preview-plan";
import { loadReelPreviewAsset } from "@evetry/core/reel-storage";

export const PREVIEW_MAX_DIMENSION = 1280;

export class PreviewMediaPool extends MediaPool {
  private closed = false;
  private videoPool = new MediaPool(loadReelPreviewAsset);
  private fallback = new Set<string>();
  private assets = new Map<string, ReelProject["assets"][number]>();
  private project: ReelProject | null = null;
  private streams = new Map<string, string>();
  private retained = new Set<string>();
  private retiring = new Set<Promise<unknown>>();
  private cursors = new Map<
    string,
    { assetId: string; cursor: Promise<FrameCursor<WrappedCanvas> | null> }
  >();
  override async getVideoFrame(
    clipId: string,
    assetId: string,
    time: number,
  ): Promise<ReelVideoFrame | null> {
    if (this.closed) return null;
    clipId = this.streams.get(clipId) ?? clipId;
    const existing = this.cursors.get(clipId);
    if (existing && existing.assetId !== assetId) {
      void existing.cursor.then((c) => c?.dispose()).catch(() => {});
      this.cursors.delete(clipId);
    }
    if (!this.cursors.has(clipId)) {
      this.cursors.set(clipId, { assetId, cursor: this.createCursor(assetId) });
    }
    let cursor: FrameCursor<WrappedCanvas> | null = null;
    const entry = this.cursors.get(clipId)!;
    let frame;
    try {
      cursor = await entry.cursor;
      frame = await cursor?.at(time);
    } catch (error) {
      if (this.closed || this.cursors.get(clipId) !== entry) return null;
      if (this.fallback.has(assetId)) throw error;
      this.fallback.add(assetId);
      await cursor?.dispose();
      this.cursors.delete(clipId);
      return this.getVideoFrame(clipId, assetId, time);
    }
    return frame
      ? {
          displayWidth: this.assets.get(assetId)?.width ?? frame.canvas.width,
          displayHeight: this.assets.get(assetId)?.height ?? frame.canvas.height,
          draw: (ctx, x, y, w, h) => ctx.drawImage(frame.canvas, x, y, w, h),
          close: () => {},
        }
      : null;
  }
  private async createCursor(assetId: string) {
    const entry = await (this.fallback.has(assetId) ? this : this.videoPool).get(assetId);
    const track = await entry.input.getPrimaryVideoTrack();
    if (!track) throw new Error("Video preview tidak tersedia.");
    const scale = Math.min(
      1,
      PREVIEW_MAX_DIMENSION / Math.max(track.displayWidth, track.displayHeight),
    );
    const sink = new CanvasSink(track, {
      // Three recent frames, current presentation, and one decoder lookahead.
      poolSize: 5,
      width: Math.max(1, Math.round(track.displayWidth * scale)),
      fit: "contain",
      alpha: await track.canBeTransparent(),
    });
    return new FrameCursor<WrappedCanvas>((time) => sink.canvases(time), 3);
  }
  override retain(ids: ReadonlySet<string>) {
    super.retain(ids);
    this.videoPool.retain(ids);
  }
  async prepare(project: ReelProject, time: number) {
    if (project !== this.project) {
      this.project = project;
      this.streams = previewStreams(project);
      this.assets = new Map(project.assets?.map(asset => [asset.id, asset]) ?? []);
    }
    const keep = new Set<string>();
    this.retained = new Set(project.tracks.flatMap((track) =>
      track.kind === "text" ? [] : track.clips
        .filter((clip) => clip.assetId && clip.start + clip.duration > time && clip.start <= time + 1)
        .map((clip) => clip.assetId!),
    ));
    const current: Promise<void>[] = [];
    for (const track of project.tracks) {
      if (track.hidden || (track.kind !== "element" && track.kind !== "video")) continue;
      for (const clip of track.clips) {
        if (!clip.assetId || (clip.element?.kind !== "image" && this.assets.get(clip.assetId)?.kind !== "image") || clip.start + clip.duration <= time || clip.start > time + 0.5) continue;
        const ready = this.getImageFrame(clip.assetId).then(() => {});
        if (clip.start <= time) current.push(ready); else void ready.catch(() => {});
      }
    }
    const active = new Set(project.tracks.flatMap((track) =>
      track.hidden || track.kind !== "video" ? [] : track.clips
        .filter((clip) => clip.start <= time && time < clip.start + clip.duration)
        .map((clip) => this.streams.get(clip.id) ?? clip.id),
    ));
    const warmed = new Set(active);
    for (const track of project.tracks) {
      if (track.hidden || track.kind !== "video") continue;
      for (const clip of [...track.clips].sort((a, b) => a.start - b.start)) {
        if (
          !clip.assetId ||
          this.assets.get(clip.assetId)?.kind === "image" ||
          clip.start + clip.duration <= time ||
          clip.start > time + 0.5
        )
          continue;
        const stream = this.streams.get(clip.id) ?? clip.id;
        keep.add(stream);
        // Warming the next contiguous cut would move the active stream ahead.
        if (clip.start > time) {
          if (warmed.has(stream)) continue;
          warmed.add(stream);
        }
        const ready = this.getVideoFrame(
          clip.id,
          clip.assetId,
          clipVideoTime(clip, time - clip.start),
        ).then((frame) => frame?.close());
        if (clip.start <= time) current.push(ready);
        else void ready.catch(() => {});
      }
    }
    for (const [id, entry] of this.cursors)
      if (!keep.has(id)) {
        const retiring = entry.cursor.then((c) => c?.dispose()).catch(() => {});
        this.retiring.add(retiring);
        void retiring.then(() => {
          this.retiring.delete(retiring);
          if (!this.retiring.size) this.retain(this.retained);
        });
        this.cursors.delete(id);
      }
    // Finish retiring decoders before releasing their input. Read the latest window
    // because a seek may have prepared another frame while retirement was pending.
    if (!this.retiring.size) this.retain(this.retained);
    await Promise.all(current);
  }
  override dispose() {
    this.closed = true;
    for (const entry of this.cursors.values())
      void entry.cursor.then((c) => c?.dispose()).catch(() => {});
    this.cursors.clear();
    this.videoPool.dispose();
    super.dispose();
  }
}
