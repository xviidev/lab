import { BlobSource, CanvasSink, EncodedPacketSink, Input, MATROSKA, MP4, QTFF, WEBM } from "mediabunny";

export class VideoReadError extends Error {}

export async function readVideo(input: Input) {
  const track = await input.getPrimaryVideoTrack();
  if (!track) throw new VideoReadError("Berkas ini tidak memiliki trek video.");
  if (!(await track.canDecode()))
    throw new VideoReadError("Codec video ini tidak didukung browser. Coba MP4 dengan codec H.264.");

  const times = new Set<number>();
  let end = -Infinity;
  const packets = new EncodedPacketSink(track);
  for await (const packet of packets.packets(undefined, undefined, { metadataOnly: true })) {
    times.add(packet.timestamp);
    end = Math.max(end, packet.timestamp + packet.duration);
  }
  const timestamps = [...times].sort((a, b) => a - b);
  if (!timestamps.length) throw new VideoReadError("Video ini tidak memiliki bingkai.");

  return {
    timestamps,
    duration: Math.max(end, timestamps[timestamps.length - 1]) - timestamps[0],
    width: track.displayWidth,
    height: track.displayHeight,
    sink: new CanvasSink(track, { alpha: true }),
    thumbnailSink: new CanvasSink(track, { width: 128, height: 72, fit: "contain", poolSize: 1 }),
  };
}

export function localVideoInput(file: Blob) {
  return new Input({ source: new BlobSource(file), formats: [MP4, QTFF, WEBM, MATROSKA] });
}

export function frameAtTime(timestamps: readonly number[], time: number) {
  let low = 0;
  let high = timestamps.length;
  while (low < high) {
    const middle = Math.floor((low + high) / 2);
    if (timestamps[middle] <= time) low = middle + 1;
    else high = middle;
  }
  return Math.max(0, low - 1);
}

export function timeLabel(seconds: number) {
  const ms = Math.max(0, Math.round(seconds * 1000));
  const minutes = Math.floor(ms / 60000);
  const remainder = String(Math.floor(ms / 1000) % 60).padStart(2, "0");
  return `${minutes}:${remainder}.${String(ms % 1000).padStart(3, "0")}`;
}
