import { afterEach, expect, test, vi } from "vitest";
import { composeModelPhoto } from "./model-photo";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

function environment(failed?: string) {
  const sources: string[] = [];
  class TestImage {
    naturalWidth = 0;
    naturalHeight = 0;
    source = "";
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    set src(value: string) {
      this.source = value;
      sources.push(value);
      [this.naturalWidth, this.naturalHeight] = value.includes("portrait")
        ? [1122, 1402]
        : [1672, 941];
      queueMicrotask(() =>
        value === failed ? this.onerror?.() : this.onload?.(),
      );
    }
  }
  const drawImage = vi.fn();
  const toDataURL = vi.fn(() => "data:image/png;base64,Y29tcG9zaXRl");
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => ({
      fillRect: vi.fn(),
      strokeRect: vi.fn(),
      fillText: vi.fn(),
      measureText: vi.fn(() => ({ width: 0 })),
      drawImage,
    }),
    toDataURL,
  };
  vi.stubGlobal("Image", TestImage);
  vi.stubGlobal("document", { createElement: () => canvas });
  return { sources, canvas, drawImage, toDataURL };
}

test("model composition includes the full portrait and all body views without cropping or stretching", async () => {
  const env = environment();
  expect(
    await composeModelPhoto({
      portraitUrl: "/models/portrait.png",
      imageUrl: "/models/body.png",
    }),
  ).toBe("data:image/png;base64,Y29tcG9zaXRl");
  expect(env.sources).toEqual(["/models/portrait.png", "/models/body.png"]);
  expect(env.drawImage).toHaveBeenCalledTimes(2);
  const [, portraitX, , portraitWidth] = env.drawImage.mock.calls[0];
  const [, bodyX] = env.drawImage.mock.calls[1];
  expect(portraitX + portraitWidth).toBeLessThanOrEqual(bodyX);
  for (const [image, x, y, width, height] of env.drawImage.mock.calls) {
    expect(width / height).toBeCloseTo(
      image.naturalWidth / image.naturalHeight,
    );
    expect(x).toBeGreaterThanOrEqual(0);
    expect(y).toBeGreaterThanOrEqual(0);
    expect(x + width).toBeLessThanOrEqual(env.canvas.width);
    expect(y + height).toBeLessThanOrEqual(env.canvas.height);
  }
  expect(env.toDataURL).toHaveBeenCalledWith("image/png");
});

test("one missing source rejects the complete model reference instead of exporting a partial identity", async () => {
  const env = environment("/models/portrait.png");
  await expect(
    composeModelPhoto({
      portraitUrl: "/models/portrait.png",
      imageUrl: "/models/body.png",
    }),
  ).rejects.toThrow("potret wajah");
  expect(env.toDataURL).not.toHaveBeenCalled();
});

test("a custom single-photo model stays unchanged and remote composition sources are rejected", async () => {
  const env = environment();
  expect(
    await composeModelPhoto({ imageUrl: "data:image/png;base64,AA==" }),
  ).toBe("data:image/png;base64,AA==");
  expect(env.sources).toEqual([]);
  await expect(
    composeModelPhoto({
      portraitUrl: "https://example.com/face.png",
      imageUrl: "/models/body.png",
    }),
  ).rejects.toThrow("lokal");
  await expect(composeModelPhoto({ imageUrl: null })).rejects.toThrow(
    "belum tersedia",
  );
});
