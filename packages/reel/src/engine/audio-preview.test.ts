import { afterEach, expect, test, vi } from "vitest";
import type { MediaPool } from "./media-pool";
import type { ReelProject } from "@evetry/core/reel-document";
import { defaultReelTransform } from "@evetry/core/reel-document";

vi.mock("mediabunny", () => ({
  AudioBufferSink: class {
    async *buffers(start: number) {
      for (let i = 0; i < 2; i++)
        yield {
          buffer: { duration: 0.1 },
          timestamp: Math.floor(start * 10) / 10 + i / 10,
          duration: 0.1,
        };
    }
  },
}));
import { AudioPreview } from "./audio-preview";

class Context {
  static last: Context;
  currentTime = 10;
  sampleRate = 48000;
  destination = {};
  nodes: { start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }[] =
    [];
  gains: { gain: { value: number } }[] = [];
  constructor() {
    Context.last = this;
  }
  resume = vi.fn(async () => {});
  close = vi.fn(async () => {});
  createGain() {
    const gain = { gain: { value: 1 }, connect: vi.fn(), disconnect: vi.fn() };
    this.gains.push(gain);
    return gain;
  }
  createBufferSource() {
    const node = {
      buffer: null,
      onended: null,
      connect: vi.fn(),
      disconnect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
    };
    this.nodes.push(node);
    return node;
  }
}
const project = (): ReelProject => ({
  version: 2,
  id: crypto.randomUUID(),
  title: "Test",
  updatedAt: 0,
  width: 1080,
  height: 1920,
  fps: 30,
  assets: [{ id: "asset", kind: "video", name: "Media", duration: 8 }],
  tracks: [
    {
      id: "track",
      kind: "video",
      name: "Video",
      hidden: false,
      muted: false,
      clips: [
        {
          id: "clip",
          assetId: "asset",
          start: 2,
          in: 1,
          duration: 3,
          volume: 0.5,
          transform: defaultReelTransform,
        },
      ],
    },
  ],
});
const pool = () => ({
  get: vi.fn(async () => ({
    input: {
      getPrimaryAudioTrack: async () => ({ canDecode: async () => true }),
    },
  })),
});
afterEach(() => vi.unstubAllGlobals());

test("audio is trimmed and scheduled ahead of the shared clock without seeking media elements", async () => {
  vi.stubGlobal("AudioContext", Context);
  const audio = new AudioPreview(pool() as unknown as MediaPool, vi.fn());
  try {
    expect(await audio.start(project(), 2.25)).toBe(true);
    const context = Context.last;
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(context.nodes[0].start.mock.calls[0][0]).toBeCloseTo(10.04, 3);
    expect(context.nodes[0].start.mock.calls[0][1]).toBeCloseTo(0.05);
    expect(context.nodes[0].start.mock.calls[0][2]).toBeCloseTo(0.05);
    context.currentTime = 10.54;
    expect(audio.time).toBeCloseTo(2.75);
    audio.pause();
    context.currentTime = 20;
    expect(audio.time).toBeCloseTo(2.75);
    expect(
      context.nodes.every((node) => node.stop.mock.calls.length === 1),
    ).toBe(true);
  } finally {
    audio.dispose();
  }
});
test("mute and volume change gain immediately without restarting the decoded stream", async () => {
  vi.stubGlobal("AudioContext", Context);
  const media = pool(),
    audio = new AudioPreview(media as unknown as MediaPool, vi.fn());
  try {
    const p = project();
    await audio.start(p, 2.25);
    const context = Context.last;
    p.tracks[0].muted = true;
    audio.sync(p, 2.25);
    expect(context.gains[0].gain.value).toBe(0);
    p.tracks[0].muted = false;
    p.tracks[0].clips[0].volume = 0.2;
    audio.sync(p, 2.25);
    expect(context.gains[0].gain.value).toBe(0.2);
    expect(media.get).toHaveBeenCalledTimes(1);
  } finally {
    audio.dispose();
  }
});
test("pausing while media is being opened cancels that playback request", async () => {
  vi.stubGlobal("AudioContext", Context);
  let release!: () => void;
  const waiting = new Promise<void>((resolve) => {
    release = resolve;
  });
  const media = {
    get: async () => {
      await waiting;
      return {
        input: {
          getPrimaryAudioTrack: async () => ({ canDecode: async () => true }),
        },
      };
    },
  };
  const audio = new AudioPreview(media as unknown as MediaPool, vi.fn());
  try {
    const starting = audio.start(project(), 2.25);
    await Promise.resolve();
    audio.pause();
    release();
    expect(await starting).toBe(false);
    expect(Context.last.nodes).toHaveLength(0);
  } finally {
    audio.dispose();
  }
});
