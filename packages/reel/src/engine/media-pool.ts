import { Input, ALL_FORMATS, BlobSource, CanvasSink, VideoSampleSink } from "mediabunny";
import { loadReelAsset } from "@evetry/core/reel-storage";
import { probeCodecSupport } from "./codec-support";
import { isEmbeddedReelSvg } from "@evetry/core/reel-document";

export type ReelVideoFrame = {
  displayWidth: number;
  displayHeight: number;
  draw: (
    context: CanvasRenderingContext2D,
    x: number,
    y: number,
    width: number,
    height: number,
  ) => void;
  close: () => void;
};

function coverBlob(canvas: HTMLCanvasElement | OffscreenCanvas): Promise<Blob | undefined> {
  if ("convertToBlob" in canvas) return canvas.convertToBlob({ type: "image/webp", quality: 0.65 });
  return new Promise((resolve) => canvas.toBlob((blob) => resolve(blob ?? undefined), "image/webp", 0.65));
}

export async function inspectImage(blob: Blob, withCover = false) {
  if (blob.size > 20 * 1024 * 1024) throw new Error("Gambar maksimal 20 MB.");
  if (blob.type === "image/svg+xml" && !isEmbeddedReelSvg(await blob.text()))
    throw new Error("SVG harus mandiri tanpa referensi luar.");
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const width = image.naturalWidth, height = image.naturalHeight;
    if (!width || !height || width * height > 40_000_000)
      throw new Error("Dimensi gambar terlalu besar.");
    let cover: Blob | undefined;
    if (withCover) {
      try {
        const scale = Math.min(160 / width, 90 / height, 1);
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(width * scale));
        canvas.height = Math.max(1, Math.round(height * scale));
        const context = canvas.getContext("2d");
        if (context) {
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          cover = await coverBlob(canvas);
        }
      } catch {
        // A cover is optional. Keep the valid source image importable.
      }
    }
    return { width, height, ...(cover ? { cover } : {}) };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export async function inspectMedia(blob: Blob) {
  if (blob.type.startsWith("image/")) {
    return { kind: "image" as const, duration: 1, ...await inspectImage(blob, true) };
  }
  const input = new Input({
    formats: ALL_FORMATS,
    source: new BlobSource(blob),
  });
  try {
    const video = await input.getPrimaryVideoTrack();
    const audio = await input.getPrimaryAudioTrack();
    if (!video && !audio)
      throw new Error("Berkas tidak memiliki video atau audio.");
    if (video && !(await probeCodecSupport(() => video.canDecode())))
      throw new Error("Codec video tidak didukung browser ini.");
    if (!video && audio && !(await probeCodecSupport(() => audio.canDecode())))
      throw new Error("Codec audio tidak didukung browser ini.");
    const duration = await input.computeDuration();
    if (!Number.isFinite(duration) || duration <= 0)
      throw new Error("Durasi media tidak valid.");
    let cover: Blob | undefined;
    if (video) {
      try {
        const sink = new CanvasSink(video, { width: 160, height: 90, fit: "contain", poolSize: 1 });
        const frame = await sink.getCanvas(await video.getFirstTimestamp());
        if (frame) cover = await coverBlob(frame.canvas);
      } catch {
        // The timeline can retry decoding a cover when the video is placed.
      }
    }
    return {
      kind: video ? ("video" as const) : ("audio" as const),
      duration,
      ...(cover ? { cover } : {}),
      ...(video
        ? { width: video.displayWidth, height: video.displayHeight, hasAudio: !!audio }
        : {}),
    };
  } finally {
    input.dispose();
  }
}

type Entry = { input: Input; sink: VideoSampleSink | null; url: string };
export class MediaPool {
  private entries = new Map<string, Promise<Entry>>();
  private images = new Map<string, Promise<{ frame: ReelVideoFrame; dispose: () => void }>>();
  private disposed = false;
  constructor(private loadAsset: (id: string) => Promise<Blob | null> = loadReelAsset) {}
  get(id: string): Promise<Entry> {
    if (this.disposed) return Promise.reject(new Error("Preview ditutup."));
    let entry = this.entries.get(id);
    if (!entry) {
      entry = this.open(id);
      this.entries.set(id, entry);
    }
    return entry;
  }
  async getVideoFrame(
    _clipId: string,
    assetId: string,
    time: number,
  ): Promise<ReelVideoFrame | null> {
    return (await this.get(assetId)).sink?.getSample(time) ?? null;
  }
  async getImageFrame(id: string): Promise<ReelVideoFrame> {
    if (this.disposed) throw new Error("Preview ditutup.");
    if (!this.images.has(id)) this.images.set(id, this.openImage(id));
    return (await this.images.get(id)!).frame;
  }
  private async openImage(id: string) {
    const blob = await this.loadAsset(id);
    if (!blob || this.disposed) throw new Error("Gambar lokal tidak tersedia.");
    if (blob.type === "image/svg+xml" && !isEmbeddedReelSvg(await blob.text()))
      throw new Error("SVG harus mandiri tanpa referensi luar.");
    const url = URL.createObjectURL(blob), image = new Image();
    const dispose = () => { image.src = ""; URL.revokeObjectURL(url); };
    try {
      image.src = url; await image.decode();
      if (this.disposed) throw new Error("Preview ditutup.");
      return { frame: { displayWidth: image.naturalWidth, displayHeight: image.naturalHeight,
        draw: (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) => ctx.drawImage(image, x, y, w, h),
        close: () => {} }, dispose };
    } catch (error) { dispose(); throw error; }
  }
  private async open(id: string): Promise<Entry> {
    const blob = await this.loadAsset(id);
    if (!blob || this.disposed) throw new Error("Media lokal tidak tersedia.");
    const input = new Input({
      formats: ALL_FORMATS,
      source: new BlobSource(blob),
    });
    try {
      const track = await input.getPrimaryVideoTrack();
      if (this.disposed) throw new Error("Preview ditutup.");
      return {
        input,
        sink: track ? new VideoSampleSink(track) : null,
        url: URL.createObjectURL(blob),
      };
    } catch (error) {
      input.dispose();
      throw error;
    }
  }
  /** Preview keeps only the current media window; export retains its inputs until completion. */
  retain(ids: ReadonlySet<string>) {
    for (const [id, pending] of this.images) if (!ids.has(id)) {
      this.images.delete(id); void pending.then(entry => entry.dispose()).catch(() => {});
    }
    for (const [id, pending] of this.entries) {
      if (ids.has(id)) continue;
      this.entries.delete(id);
      void pending
        .then((entry) => {
          entry.input.dispose();
          URL.revokeObjectURL(entry.url);
        })
        .catch(() => {});
    }
  }
  dispose() {
    this.disposed = true;
    this.retain(new Set());
  }
}
