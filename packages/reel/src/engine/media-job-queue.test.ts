import { expect, test, vi } from "vitest";
import { MediaJobQueue, type MediaJobStatus } from "./media-job-queue";

const tick = () => new Promise(resolve => setTimeout(resolve, 0));

test("cached media skips conversion and new jobs run one at a time", async () => {
  let release!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  let states: Record<string, MediaJobStatus> = {};
  const ready = vi.fn(), starting = vi.fn();
  const run = vi.fn(async (_project: string, id: string, _signal: AbortSignal, progress: (n: number) => void) => {
    progress(50);
    if (id === "a") await gate;
  });
  const queue = new MediaJobQueue("project", next => { states = next; }, ready, starting,
    { read: async id => id === "cached" ? {} : null, run });
  await queue.add(["cached", "a", "b"]);
  expect(states.cached?.phase).toBe("ready");
  expect(states.a?.progress).toBe(50);
  expect(states.b?.phase).toBe("queued");
  expect(run).toHaveBeenCalledOnce();
  release(); await tick();
  expect(run.mock.calls.map(call => call[1])).toEqual(["a", "b"]);
  expect(ready).toHaveBeenCalledTimes(3);
  expect(starting).toHaveBeenCalledTimes(2);
  await queue.add(["a", "b"]);
  expect(run).toHaveBeenCalledTimes(2);
  queue.dispose();
});

test("queued and active work can be cancelled, retried, and disposed without late publication", async () => {
  let states: Record<string, MediaJobStatus> = {};
  const signals: AbortSignal[] = [];
  const ready = vi.fn(), changed = vi.fn(next => { states = next; });
  const run = vi.fn(async (_p: string, _id: string, signal: AbortSignal) => {
    signals.push(signal);
    await new Promise<void>((resolve, reject) => {
      signal.addEventListener("abort", () => reject(new DOMException("Cancelled", "AbortError")), { once: true });
      if (signals.length > 1) resolve();
    });
  });
  const queue = new MediaJobQueue("project", changed, ready, () => {}, { read: async () => null, run });
  await queue.add(["a", "b"]);
  queue.cancel("b"); queue.cancel("a");
  expect(signals[0]?.aborted).toBe(true);
  await tick();
  expect(states.a?.phase).toBe("cancelled");
  expect(states.b?.phase).toBe("cancelled");
  queue.retry("b"); await tick();
  expect(states.b?.phase).toBe("ready");
  expect(run).toHaveBeenCalledTimes(2);
  const count = changed.mock.calls.length;
  queue.dispose();
  await queue.add(["late"]);
  expect(changed).toHaveBeenCalledTimes(count);
  expect(ready).toHaveBeenCalledOnce();
});

test("cancelling while cache lookup is pending cannot enqueue a late conversion", async () => {
  let release!: (value: null) => void;
  let states: Record<string, MediaJobStatus> = {};
  const run = vi.fn();
  const queue = new MediaJobQueue("project", next => { states = next; }, () => {}, () => {},
    { read: () => new Promise(resolve => { release = resolve; }), run });
  const checking = queue.add(["a"]);
  queue.cancel("a"); release(null); await checking;
  expect(states.a?.phase).toBe("cancelled");
  expect(run).not.toHaveBeenCalled();
  queue.dispose();
});

test("pausing aborts active work, resumes it once, and reset allows a completed cache to rebuild", async () => {
  let states: Record<string, MediaJobStatus> = {};
  const run = vi.fn(async (_p: string, _id: string, signal: AbortSignal) => {
    if (run.mock.calls.length === 1) await new Promise<void>((_resolve, reject) =>
      signal.addEventListener("abort", () => reject(new Error("Aborted")), { once: true }));
  });
  const queue = new MediaJobQueue("p", value => { states = value; }, () => {}, () => {},
    { read: async () => null, run });
  await queue.add(["a"]);
  queue.setPaused(true); await tick();
  expect(states.a?.phase).toBe("queued");
  expect(run).toHaveBeenCalledOnce();
  queue.setPaused(false); await tick();
  expect(states.a?.phase).toBe("ready");
  expect(run).toHaveBeenCalledTimes(2);
  queue.reset("a"); queue.retry("a"); await tick();
  expect(run).toHaveBeenCalledTimes(3);
  queue.dispose();
});

test("viewport retention cancels offscreen work and prioritizes newly visible media", async () => {
  const run = vi.fn(async (_p: string, id: string, signal: AbortSignal) => {
    if (id === "old") await new Promise<void>((_resolve, reject) =>
      signal.addEventListener("abort", () => reject(new Error("Aborted")), { once: true }));
  });
  const queue = new MediaJobQueue("p", () => {}, () => {}, () => {}, { read: async () => null, run });
  await queue.add(["old", "queued"]);
  queue.retain(new Set(["visible"]));
  await queue.add(["visible"]); await tick();
  expect(run.mock.calls.map(call => call[1])).toEqual(["old", "visible"]);
  queue.dispose();
});
