import { afterEach, expect, test, vi } from "vitest";
import { createStoryboard, storyboardSchema } from "@evetry/core/storyboard";
import { loadStoryboardBackgroundPhoto } from "./background-photos";
import { readStoryboardImage } from "./StoryboardImageUpload";

vi.mock("./StoryboardImageUpload", () => ({ readStoryboardImage: vi.fn() }));
afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

test("selected app backgrounds become embedded local snapshots, not saved asset paths", async () => {
  const imageUrl = "data:image/jpeg;base64,AQ==";
  vi.mocked(readStoryboardImage).mockResolvedValue(imageUrl);
  const fetcher = vi
    .fn()
    .mockResolvedValue({
      ok: true,
      blob: async () => new Blob(["jpeg"], { type: "image/jpeg" }),
    });
  vi.stubGlobal("fetch", fetcher);
  const controller = new AbortController();
  const reference = await loadStoryboardBackgroundPhoto(
    { id: "studio", label: "Studio", src: "/bg/studio.jpeg" },
    controller.signal,
  );
  expect(fetcher).toHaveBeenCalledWith("/bg/studio.jpeg", {
    credentials: "omit",
    signal: controller.signal,
  });
  expect(readStoryboardImage).toHaveBeenCalledWith(expect.any(File));
  expect(reference).toEqual({ presetId: "studio", imageUrl });
  const restored = storyboardSchema.parse(
    JSON.parse(
      JSON.stringify({ ...createStoryboard(), backgroundReference: reference }),
    ),
  );
  expect(restored.backgroundReference).toEqual(reference);
  expect(
    storyboardSchema.safeParse({
      ...createStoryboard(),
      backgroundReference: { presetId: "studio", imageUrl: "/bg/studio.jpeg" },
    }).success,
  ).toBe(false);
});

test("missing or undecodable backgrounds fail without creating a reference", async () => {
  const photo = { id: "studio", label: "Studio", src: "/bg/studio.jpeg" };
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false }));
  await expect(loadStoryboardBackgroundPhoto(photo)).rejects.toThrow(
    "Studio tidak dapat dimuat",
  );
  expect(readStoryboardImage).not.toHaveBeenCalled();
  vi.stubGlobal(
    "fetch",
    vi
      .fn()
      .mockResolvedValue({
        ok: true,
        blob: async () => new Blob([], { type: "image/jpeg" }),
      }),
  );
  vi.mocked(readStoryboardImage).mockRejectedValue(
    new Error("Gambar tidak dapat dimuat."),
  );
  await expect(loadStoryboardBackgroundPhoto(photo)).rejects.toThrow(
    "Gambar tidak dapat dimuat",
  );
});
