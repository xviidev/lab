/** Sequential audio scheduling on the same AudioContext clock used by the video preview. */
import { AudioBufferSink, type WrappedAudioBuffer } from "mediabunny";
import type { ReelClip, ReelProject } from "@evetry/core/reel-document";
import type { MediaPool } from "./media-pool";
import { audioTransitionGain } from "./transitions";

type AudioJob = {
  clip: ReelClip;
  iterator: AsyncGenerator<WrappedAudioBuffer>;
  first: WrappedAudioBuffer | null;
  gain: GainNode;
  nodes: Set<AudioBufferSourceNode>;
  pumping: boolean;
  cancelled: boolean;
};
export function clipAudioKey(clip: ReelClip) {
  return [clip.assetId, clip.start, clip.in, clip.duration, clip.audioRate ?? 1, !!clip.reversed, JSON.stringify(clip.transitionIn)].join(":");
}
export function audioSourceKey(project: ReelProject) {
  return JSON.stringify(
    project.tracks
      .filter((t) => t.kind === "video" || t.kind === "audio")
      .map((t) => [t.id, t.clips.map((c) => [c.id, clipAudioKey(c)])]),
  );
}

export class AudioPreview {
  private context: AudioContext | null = null;
  private jobs = new Map<string, AudioJob>();
  private pending = new Map<string, Promise<AudioJob | null>>();
  private silent = new Set<string>();
  private generation = 0;
  private disposed = false;
  private running = false;
  private base = 0;
  private anchor = 0;
  private latest: ReelProject | null = null;
  constructor(
    private pool: MediaPool,
    private onError: (message: string) => void,
  ) {}
  get time() {
    return this.running && this.context
      ? this.base + Math.max(0, this.context.currentTime - this.anchor)
      : this.base;
  }
  /** Called synchronously from the play gesture, before awaiting media preparation. */
  unlock() {
    this.context ??= new AudioContext({
      sampleRate: 48000,
      latencyHint: "interactive",
    });
    return this.context.resume();
  }
  async start(project: ReelProject, time: number) {
    this.pause();
    const generation = this.generation;
    this.latest = project;
    this.base = time;
    await this.unlock();
    const active = project.tracks.flatMap((track) =>
      (track.kind !== "video" && track.kind !== "audio") || track.muted || track.hidden
        ? []
        : track.clips.filter(
            (clip) =>
              clip.assetId &&
              !clip.reversed &&
              clip.volume > 0 &&
              project.assets.find(asset => asset.id === clip.assetId)?.kind !== "image" &&
              clip.start <= time &&
              time < clip.start + clip.duration,
          ),
    );
    await Promise.all(
      active.map((clip) => this.prepare(clip, time, generation)),
    );
    if (this.disposed || generation !== this.generation) return false;
    this.anchor = this.context!.currentTime + 0.04;
    this.running = true;
    for (const job of this.jobs.values()) void this.pump(job, generation);
    this.sync(project, time);
    return true;
  }
  sync(project: ReelProject, time: number) {
    this.latest = project;
    if (!this.running) return;
    const eligible = new Map(
      project.tracks.flatMap((track) =>
        (track.kind !== "video" && track.kind !== "audio")
          ? []
          : track.clips.map(
              (clip) =>
                [
                  clip.id,
                  { clip, track, audible: !track.muted && !track.hidden },
                ] as const,
            ),
      ),
    );
    for (const [id, job] of this.jobs) {
      const current = eligible.get(id);
      if (
        !current ||
        clipAudioKey(current.clip) !== clipAudioKey(job.clip) ||
        current.clip.start + current.clip.duration <= time ||
        current.clip.start > time + 1
      ) {
        this.cancel(job);
        this.jobs.delete(id);
      } else {
        const value = current.audible ? current.clip.volume * audioTransitionGain(current.track, current.clip, time) : 0;
        if (typeof job.gain.gain.setTargetAtTime === "function") job.gain.gain.setTargetAtTime(value, this.context!.currentTime, 0.005);
        else job.gain.gain.value = value;
      }
    }
    for (const { clip, audible } of eligible.values()) {
      if (
        !audible ||
        !clip.assetId ||
        clip.reversed ||
        this.silent.has(clip.assetId) ||
        clip.volume === 0 ||
        project.assets.find(asset => asset.id === clip.assetId)?.kind === "image" ||
        clip.start + clip.duration <= time ||
        clip.start > time + 1 ||
        this.jobs.has(clip.id) ||
        this.pending.has(clip.id)
      )
        continue;
      const generation = this.generation;
      void this.prepare(clip, time, generation)
        .then((job) => {
          if (job && this.running && generation === this.generation)
            void this.pump(job, generation);
        })
        .catch((error) => {
          if (!this.disposed && generation === this.generation &&
              clip.start + clip.duration > this.time)
            this.onError(
              error instanceof Error
                ? error.message
                : "Audio tidak dapat diputar.",
            );
        });
    }
  }
  private prepare(
    clip: ReelClip,
    time: number,
    generation: number,
  ): Promise<AudioJob | null> {
    const existing = this.jobs.get(clip.id);
    if (existing) return Promise.resolve(existing);
    const pending = this.pending.get(clip.id);
    if (pending) return pending;
    const request = (async () => {
      const entry = await this.pool.get(clip.assetId!);
      const track = await entry.input.getPrimaryAudioTrack();
      if (!track) {
        this.silent.add(clip.assetId!);
        return null;
      }
      if (this.disposed || generation !== this.generation) return null;
      if (!(await track.canDecode()))
        throw new Error("Codec audio tidak didukung browser ini.");
      const rate = clip.audioRate ?? 1;
      const iterator = new AudioBufferSink(track).buffers(
        clip.in + Math.max(0, time - clip.start) * rate,
        clip.in + clip.duration * rate,
      );
      const first = (await iterator.next()).value ?? null;
      if (this.disposed || generation !== this.generation ||
          (this.running && clip.start + clip.duration <= this.time)) {
        await iterator.return();
        return null;
      }
      const gain = this.context!.createGain();
      const current = this.latest?.tracks
        .flatMap((t) =>
          t.clips
            .filter((c) => c.id === clip.id)
            .map((c) => ({ clip: c, track: t, audible: !t.muted && !t.hidden })),
        )
        .at(0);
      gain.gain.value = current?.audible ? current.clip.volume * audioTransitionGain(current.track, current.clip, time) : 0;
      gain.connect(this.context!.destination);
      const job: AudioJob = {
        clip,
        iterator,
        first,
        gain,
        nodes: new Set(),
        pumping: false,
        cancelled: false,
      };
      this.jobs.set(clip.id, job);
      return job;
    })().finally(() => {
      if (this.pending.get(clip.id) === request) this.pending.delete(clip.id);
    });
    this.pending.set(clip.id, request);
    return request;
  }
  private async pump(job: AudioJob, generation: number) {
    if (job.pumping) return;
    job.pumping = true;
    const rate = job.clip.audioRate ?? 1;
    try {
      let value = job.first;
      job.first = null;
      while (value && !job.cancelled && generation === this.generation) {
        const context = this.context!;
        const from = Math.max(
          value.timestamp,
          job.clip.in,
          job.clip.in + (this.base - job.clip.start) * rate,
        );
        const to = Math.min(
          value.timestamp + value.buffer.duration,
          job.clip.in + job.clip.duration * rate,
        );
        let when =
          this.anchor + job.clip.start + (from - job.clip.in) / rate - this.base;
        when = Math.round(when * context.sampleRate) / context.sampleRate;
        while (
          !job.cancelled &&
          generation === this.generation &&
          when - context.currentTime > 1
        )
          await new Promise((resolve) => setTimeout(resolve, 25));
        if (job.cancelled || generation !== this.generation) break;
        const late = Math.max(0, context.currentTime - when) * rate;
        if (to - from > late) {
          const node = context.createBufferSource();
          node.buffer = value.buffer;
          if (rate !== 1) node.playbackRate.value = rate;
          node.connect(job.gain);
          job.nodes.add(node);
          node.onended = () => {
            job.nodes.delete(node);
            node.disconnect();
          };
          node.start(
            Math.max(when, context.currentTime),
            from - value.timestamp + late,
            to - from - late,
          );
        }
        value = (await job.iterator.next()).value ?? null;
      }
    } catch (error) {
      if (!this.disposed && !job.cancelled && generation === this.generation)
        this.onError(
          error instanceof Error ? error.message : "Audio tidak dapat diputar.",
        );
    } finally {
      await job.iterator.return(undefined).catch(() => {});
    }
  }
  private cancel(job: AudioJob) {
    job.cancelled = true;
    for (const node of job.nodes) {
      try {
        node.stop();
      } catch {}
      node.disconnect();
    }
    job.nodes.clear();
    job.gain.disconnect();
    void job.iterator.return(undefined).catch(() => {});
  }
  pause() {
    this.base = this.time;
    this.running = false;
    this.generation++;
    for (const job of this.jobs.values()) this.cancel(job);
    this.jobs.clear();
    this.pending.clear();
  }
  dispose() {
    this.pause();
    this.disposed = true;
    void this.context?.close().catch(() => {});
    this.context = null;
  }
}
