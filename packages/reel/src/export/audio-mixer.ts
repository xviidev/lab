import { AudioBufferSink } from "mediabunny";
import type { ReelClip, ReelProject, ReelTrack } from "@evetry/core/reel-document";
import { audioTransitionGain } from "../engine/transitions";
import type { MediaPool } from "../engine/media-pool";

export const AUDIO_SAMPLE_RATE = 48000;

/** Intersection in timeline seconds; the corresponding source offset advances with trim. */
export function audioWindow(clip: ReelClip, start: number, end: number) {
  const rate = clip.audioRate ?? 1;
  const from = Math.max(start, clip.start);
  const to = Math.min(end, clip.start + clip.duration);
  return to > from
    ? {
        from,
        to,
        sourceFrom: clip.in + (from - clip.start) * rate,
        sourceTo: clip.in + (to - clip.start) * rate,
      }
    : null;
}

export class ExportAudioMixer {
  private sinks = new Map<string, AudioBufferSink>();
  private clips: { clip: ReelClip; track: ReelTrack }[] = [];
  get hasAudio() {
    return this.clips.length > 0;
  }

  async prepare(project: ReelProject, pool: MediaPool, signal: AbortSignal) {
    for (const track of project.tracks) {
      if ((track.kind !== "video" && track.kind !== "audio") || track.muted || track.hidden) continue;
      for (const clip of track.clips) {
        signal.throwIfAborted();
        if (!clip.assetId || clip.reversed || clip.volume === 0 ||
          project.assets.find(asset => asset.id === clip.assetId)?.kind === "image") continue;
        if (!this.sinks.has(clip.assetId)) {
          const entry = await pool.get(clip.assetId);
          const audio = await entry.input.getPrimaryAudioTrack();
          if (!audio) continue;
          if (!(await audio.canDecode()))
            throw new Error("Codec audio sumber tidak didukung browser ini.");
          this.sinks.set(clip.assetId, new AudioBufferSink(audio));
        }
        this.clips.push({ clip, track });
      }
    }
  }

  async render(start: number, end: number, signal: AbortSignal) {
    const frames =
      Math.round(end * AUDIO_SAMPLE_RATE) -
      Math.round(start * AUDIO_SAMPLE_RATE);
    const context = new OfflineAudioContext(2, frames, AUDIO_SAMPLE_RATE);
    for (const { clip, track } of this.clips) {
      const window = audioWindow(clip, start, end);
      if (!window || !clip.assetId) continue;
      const rate = clip.audioRate ?? 1;
      const sink = this.sinks.get(clip.assetId)!;
      const gain = context.createGain();
      gain.gain.value = clip.volume;
      if (track.clips.some(item => item.transitionIn)) {
        const curve = Float32Array.from({ length: 128 }, (_, i) =>
          clip.volume * audioTransitionGain(track, clip, start + (end - start) * i / 127));
        gain.gain.setValueCurveAtTime(curve, 0, end - start);
      }
      gain.connect(context.destination);
      for await (const { buffer, timestamp } of sink.buffers(
        window.sourceFrom,
        window.sourceTo,
      )) {
        signal.throwIfAborted();
        const from = Math.max(timestamp, window.sourceFrom);
        const to = Math.min(timestamp + buffer.duration, window.sourceTo);
        if (to <= from) continue;
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.playbackRate.value = rate;
        source.connect(gain);
        source.start(
          Math.max(0, clip.start + (from - clip.in) / rate - start),
          from - timestamp,
          to - from,
        );
      }
    }
    signal.throwIfAborted();
    return context.startRendering();
  }
}
