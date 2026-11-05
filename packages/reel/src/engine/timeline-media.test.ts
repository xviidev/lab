import { expect, test } from "vitest";
import { accumulatePeaks, waveformBins, waveformRange, thumbnailTimes, thumbnailIndex } from "./timeline-media";

test("waveform includes both channels, silence and clipping without shifting negative timestamps", () => {
  const peaks = new Float32Array(4);
  accumulatePeaks(peaks, 1, new Float32Array([1, 0.2, -0.5, 2, NaN, 1]), -0.25, 4);
  accumulatePeaks(peaks, 1, new Float32Array([0, -0.8, 0, 0]), 0, 4);
  expect([...peaks]).toEqual([expect.closeTo(0.2), expect.closeTo(0.8), 1, 0]);
  expect(waveformRange(peaks, 1, 0.25, 0.5)).toBeCloseTo(0.8);
  expect(waveformRange(peaks, 1, 0.75, 1)).toBe(0);
  expect(waveformBins(7200)).toBe(20000);
  expect(waveformBins(6)).toBe(300);
});

test("thumbnail sampling is bounded and source selection follows trimmed time", () => {
  expect(thumbnailTimes(3)).toEqual([0, 1, 2]);
  const long = thumbnailTimes(7200);
  expect(long).toHaveLength(64);
  expect(long.at(-1)).toBeLessThan(7200);
  expect(thumbnailIndex([0, 1, 2, 3], 2.1)).toBe(2);
  expect(thumbnailIndex([0, 1, 2, 3], 0.5)).toBe(0);
});
