import { afterEach, describe, expect, it, vi } from "vitest";
import {
  dataUrlToImageFile,
  extractImageFilesFromClipboardEvent,
  extractImageFilesFromDataTransfer,
  isImageClipboardSupported,
  readImageFilesFromClipboard,
} from "./clipboard";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("extractImageFilesFromDataTransfer", () => {
  it("returns empty array for null/undefined", () => {
    expect(extractImageFilesFromDataTransfer(null)).toEqual([]);
    expect(extractImageFilesFromDataTransfer(undefined)).toEqual([]);
  });

  it("extracts images from items", () => {
    const pngFile = new File(["dummy png"], "shot.png", { type: "image/png" });
    const textFile = new File(["dummy txt"], "note.txt", { type: "text/plain" });

    const mockDataTransfer = {
      items: [
        {
          kind: "file",
          type: "image/png",
          getAsFile: () => pngFile,
        },
        {
          kind: "file",
          type: "text/plain",
          getAsFile: () => textFile,
        },
      ],
      files: [],
    } as unknown as DataTransfer;

    const result = extractImageFilesFromDataTransfer(mockDataTransfer);
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("shot.png");
  });

  it("extracts images from files and deduplicates with items", () => {
    const jpgFile = new File(["dummy jpg"], "photo.jpg", { type: "image/jpeg" });
    const mockDataTransfer = {
      items: [
        {
          kind: "file",
          type: "image/jpeg",
          getAsFile: () => jpgFile,
        },
      ],
      files: [jpgFile],
    } as unknown as DataTransfer;

    const result = extractImageFilesFromDataTransfer(mockDataTransfer);
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("photo.jpg");
  });
});

describe("dataUrlToImageFile", () => {
  it("converts data:image URL to File", async () => {
    const dataUrl = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
    const file = await dataUrlToImageFile(dataUrl, "test.png");
    expect(file).not.toBeNull();
    expect(file?.name).toBe("test.png");
    expect(file?.type).toBe("image/png");
  });

  it("returns null for non-image data URL", async () => {
    expect(await dataUrlToImageFile("data:text/plain;base64,aGVsbG8=")).toBeNull();
    expect(await dataUrlToImageFile("https://example.com/image.png")).toBeNull();
  });
});

describe("extractImageFilesFromClipboardEvent", () => {
  it("extracts direct images", async () => {
    const file = new File(["data"], "paste.png", { type: "image/png" });
    const event = {
      clipboardData: {
        items: [{ kind: "file", type: "image/png", getAsFile: () => file }],
        files: [],
        getData: () => "",
      },
    } as unknown as ClipboardEvent;

    const files = await extractImageFilesFromClipboardEvent(event);
    expect(files).toHaveLength(1);
    expect(files[0].name).toBe("paste.png");
  });

  it("falls back to data URL in text/plain", async () => {
    const dataUrl = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
    const event = {
      clipboardData: {
        items: [],
        files: [],
        getData: (format: string) => (format === "text/plain" ? dataUrl : ""),
      },
    } as unknown as ClipboardEvent;

    const files = await extractImageFilesFromClipboardEvent(event);
    expect(files).toHaveLength(1);
    expect(files[0].type).toBe("image/png");
  });
});

describe("readImageFilesFromClipboard", () => {
  it("throws error if clipboard API is not available", async () => {
    vi.stubGlobal("navigator", {});
    await expect(readImageFilesFromClipboard()).rejects.toThrow("tidak didukung");
  });

  it("reads image file from navigator.clipboard.read()", async () => {
    const blob = new Blob(["image data"], { type: "image/png" });
    const mockItem = {
      types: ["image/png"],
      getType: vi.fn().mockResolvedValue(blob),
    };
    vi.stubGlobal("navigator", {
      clipboard: {
        read: vi.fn().mockResolvedValue([mockItem]),
      },
    });

    const files = await readImageFilesFromClipboard();
    expect(files).toHaveLength(1);
    expect(files[0].type).toBe("image/png");
    expect(files[0].name).toMatch(/^tempel-\d+\.png$/);
  });

  it("throws error if clipboard contains no images", async () => {
    const textBlob = new Blob(["hello"], { type: "text/plain" });
    const mockItem = {
      types: ["text/plain"],
      getType: vi.fn().mockResolvedValue(textBlob),
    };
    vi.stubGlobal("navigator", {
      clipboard: {
        read: vi.fn().mockResolvedValue([mockItem]),
      },
    });

    await expect(readImageFilesFromClipboard()).rejects.toThrow("tidak berisi gambar");
  });
});
