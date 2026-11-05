import { Input, ALL_FORMATS, BlobSource, CanvasSink, AudioSampleSink } from "mediabunny";
import { accumulatePeaks, thumbnailTimes, waveformBins } from "./timeline-media";
import type { StoredReelTimeline } from "@evetry/core/projects";

self.onmessage = async (event: MessageEvent<{ original: Blob; video: Blob }>) => {
  const original = new Input({ formats: ALL_FORMATS, source: new BlobSource(event.data.original) });
  const videoInput = new Input({ formats: ALL_FORMATS, source: new BlobSource(event.data.video) });
  try {
    const duration = await original.computeDuration();
    const result: StoredReelTimeline = { version: 1, duration, thumbnails: [], peaks: new Float32Array() };
    const thumbnails = async (input: Input) => {
      const video = await input.getPrimaryVideoTrack();
      if (!video) throw new Error("Video sumber tidak tersedia.");
      const frames: StoredReelTimeline["thumbnails"] = [];
      const times = thumbnailTimes(duration);
      const sink = new CanvasSink(video, { width: 160, height: 90, fit: "contain", poolSize: 1 });
      let i = 0;
      for await (const frame of sink.canvasesAtTimestamps(times)) {
        const time = times[i++]!;
        if (frame) frames.push({ time,
          blob: await (frame.canvas as OffscreenCanvas).convertToBlob({ type: "image/webp", quality: 0.65 }) });
      }
      return frames;
    };
    if (await original.getPrimaryVideoTrack()) {
      try { result.thumbnails = await thumbnails(videoInput); }
      catch { result.thumbnails = await thumbnails(original); }
    }
    const audio = await original.getPrimaryAudioTrack();
    if (audio) {
      if (!(await audio.canDecode())) throw new Error("Gelombang audio tidak didukung untuk codec ini.");
      result.peaks = new Float32Array(waveformBins(duration));
      for await (const sample of new AudioSampleSink(audio).samples()) {
        try {
          for (let channel = 0; channel < sample.numberOfChannels; channel++) {
            const data = new Float32Array(sample.numberOfFrames);
            sample.copyTo(data, { planeIndex: channel, format: "f32-planar" });
            accumulatePeaks(result.peaks, duration, data, sample.timestamp, sample.sampleRate);
          }
        } finally { sample.close(); }
      }
    }
    self.postMessage({ type: "done", result });
  } catch (error) {
    self.postMessage({ type: "error", message: error instanceof Error ? error.message : "Tampilan media gagal dibuat." });
  } finally { original.dispose(); videoInput.dispose(); }
};
