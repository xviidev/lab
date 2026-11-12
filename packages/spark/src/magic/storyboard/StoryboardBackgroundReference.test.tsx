import { describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { StoryboardBackgroundReference } from "./StoryboardBackgroundReference";
import { readStoryboardImage } from "./StoryboardImageUpload";
import {
  findStoryboardBackgroundPreset,
  usesManualFrameRoomHeight,
  type StoryboardBackgroundPhoto,
} from "./background-photos";

const PRESETS: StoryboardBackgroundPhoto[] = [
  {
    id: "studio",
    label: "Studio",
    src: "/bg/studio.jpeg",
    roomHeight: "standard",
  },
  {
    id: "panel-kayu",
    label: "Panel kayu",
    src: "/bg/panel-kayu.jpg",
    roomHeight: "tall",
  },
];

describe("StoryboardBackgroundReference", () => {
  it("separates photo backgrounds and prompt-only backgrounds into tabs", () => {
    const settingOptions = [
      { value: "studio-white", label: "Studio Putih Polos" },
      { value: "cafe", label: "Kafe Estetik Modern" },
    ];
    const promptTabHtml = renderToStaticMarkup(
      <StoryboardBackgroundReference
        photos={PRESETS}
        settingPreset="studio-white"
        settingOptions={settingOptions}
        onChange={() => {}}
        onError={() => {}}
      />,
    );
    expect(promptTabHtml).toContain('role="tablist"');
    expect(promptTabHtml).toContain("Dengan foto");
    expect(promptTabHtml).toContain("Hanya prompt");
    expect(promptTabHtml).toContain("Studio Putih Polos");
    expect(promptTabHtml).toContain("Kafe Estetik Modern");
    expect(promptTabHtml).not.toContain("Unggah foto sendiri");

    const photoTabHtml = renderToStaticMarkup(
      <StoryboardBackgroundReference
        photos={PRESETS}
        value={{
          presetId: "panel-kayu",
          imageUrl: "data:image/jpeg;base64,AQ==",
        }}
        settingPreset="studio-white"
        settingOptions={settingOptions}
        onChange={() => {}}
        onError={() => {}}
      />,
    );
    expect(photoTabHtml).toContain('role="tablist"');
    expect(photoTabHtml).toContain("Studio");
    expect(photoTabHtml).toContain("Panel kayu");
    expect(photoTabHtml).toContain("Unggah foto sendiri");
    expect(photoTabHtml).not.toContain("Studio Putih Polos");
  });

  it("shows the preset built-in room height when a preset photo is active", () => {
    const html = renderToStaticMarkup(
      <StoryboardBackgroundReference
        photos={PRESETS}
        value={{
          presetId: "panel-kayu",
          imageUrl: "data:image/jpeg;base64,AQ==",
        }}
        onChange={() => {}}
        onError={() => {}}
      />,
    );
    expect(html).toContain("Panel kayu");
    expect(html).toContain("Tinggi ruangan bawaan preset:");
    expect(html).toContain("Tinggi (3,5–4 m)");
  });

  it("shows upload controls when a custom background is uploaded", () => {
    const html = renderToStaticMarkup(
      <StoryboardBackgroundReference
        photos={PRESETS}
        value={{ imageUrl: "data:image/png;base64,AQ==" }}
        onChange={() => {}}
        onError={() => {}}
      />,
    );
    expect(html).toContain("Ganti foto latar");
    expect(html).toContain("Hapus foto latar");
  });

  it("shows inherit, upload, and file input cleanly in per-frame list mode", () => {
    const html = renderToStaticMarkup(
      <StoryboardBackgroundReference
        photos={[]}
        value={{}}
        frameNumber={2}
        onChange={() => {}}
        onError={() => {}}
      />,
    );
    expect(html).toContain("Foto utama / ikuti Step 1");
    expect(html).toContain("Unggah foto sendiri");
    expect(html).toContain("Unggah foto latar");
    expect(html).toContain('type="file"');
  });
});

describe("background preset metadata and manual room height rules", () => {
  it("resolves preset metadata and disables manual frame room height for preset photos", () => {
    const preset = findStoryboardBackgroundPreset(
      { presetId: "panel-kayu", imageUrl: "data:image/jpeg;base64,AQ==" },
      PRESETS,
    );
    expect(preset?.roomHeight).toBe("tall");
    expect(
      usesManualFrameRoomHeight({
        backgroundReference: {
          presetId: "panel-kayu",
          imageUrl: "data:image/jpeg;base64,AQ==",
        },
        backgroundPhotos: PRESETS,
      }),
    ).toBe(false);
  });

  it("requires manual frame room height for uploaded custom backgrounds and text overrides", () => {
    expect(
      usesManualFrameRoomHeight({
        backgroundReference: { imageUrl: "data:image/png;base64,AQ==" },
        backgroundPhotos: PRESETS,
      }),
    ).toBe(true);
    expect(
      usesManualFrameRoomHeight({
        backgroundOverride: "Teras kafe terbuka",
        backgroundPhotos: PRESETS,
      }),
    ).toBe(true);
    expect(
      usesManualFrameRoomHeight({
        backgroundPhotos: PRESETS,
      }),
    ).toBe(false);
  });
});

describe("readStoryboardImage", () => {
  it("rejects unsupported MIME types", async () => {
    const gif = new File(["gif"], "anim.gif", { type: "image/gif" });
    await expect(readStoryboardImage(gif)).rejects.toThrow(
      "Gunakan gambar PNG, JPG, atau WebP.",
    );
  });

  it("accepts image/jpg and extension fallback when MIME type is empty", async () => {
    const originalFileReader = globalThis.FileReader;
    const originalImage = globalThis.Image;
    class StubFileReader {
      result: string | null = null;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      readAsDataURL() {
        this.result = "data:image/jpeg;base64,AQ==";
        this.onload?.();
      }
    }
    class StubImage {
      src = "";
      async decode() {}
    }
    vi.stubGlobal("FileReader", StubFileReader);
    vi.stubGlobal("Image", StubImage);
    try {
      const jpgMime = new File(["jpg"], "room.jpg", { type: "image/jpg" });
      await expect(readStoryboardImage(jpgMime)).resolves.toBe(
        "data:image/jpeg;base64,AQ==",
      );
      const emptyMime = new File(["webp"], "room.webp", { type: "" });
      await expect(readStoryboardImage(emptyMime)).resolves.toBe(
        "data:image/jpeg;base64,AQ==",
      );
    } finally {
      vi.stubGlobal("FileReader", originalFileReader);
      vi.stubGlobal("Image", originalImage);
    }
  });
});
