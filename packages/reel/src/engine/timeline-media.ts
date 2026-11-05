export const MAX_WAVEFORM_BINS = 20000;

export function waveformBins(duration: number) {
  return Math.min(MAX_WAVEFORM_BINS, Math.max(1, Math.ceil(duration * 50)));
}

/** Accumulate every channel without keeping decoded audio after this block. */
export function accumulatePeaks(peaks: Float32Array, duration: number, channel: Float32Array,
  timestamp: number, sampleRate: number) {
  for (let i = 0; i < channel.length; i++) {
    const time = timestamp + i / sampleRate;
    if (time < 0 || time >= duration) continue;
    const bin = Math.min(peaks.length - 1, Math.floor(time / duration * peaks.length));
    const peak = Math.min(1, Math.abs(channel[i]!));
    if (Number.isFinite(peak) && peak > peaks[bin]!) peaks[bin] = peak;
  }
}

export function thumbnailTimes(duration: number) {
  const count = Math.min(64, Math.max(1, Math.ceil(duration)));
  return Array.from({ length: count }, (_, i) => i * duration / count);
}

/** Choose thumbnails by source time, including trim and the visible portion of the clip. */
export function thumbnailIndex(times: number[], time: number) {
  let index = 0;
  for (let i = 1; i < times.length; i++) {
    if (times[i]! > time) break;
    index = i;
  }
  return index;
}

export function waveformRange(peaks: Float32Array, sourceDuration: number, from: number, to: number) {
  const first = Math.max(0, Math.floor(from / sourceDuration * peaks.length));
  const end = Math.min(peaks.length, Math.max(first + 1, Math.ceil(to / sourceDuration * peaks.length)));
  let peak = 0;
  for (let i = first; i < end; i++) peak = Math.max(peak, peaks[i]!);
  return peak;
}
