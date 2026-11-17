import { expect, test } from "vitest";
import { FrameCursor } from "./frame-cursor";

test("forward playback shares one sequential decoder and reuses the current frame", async () => {
  let opened = 0,
    closed = 0;
  const cursor = new FrameCursor(async function* (time) {
    opened++;
    try {
      for (let i = Math.floor(time * 30); i < 120; i++)
        yield { timestamp: i / 30, duration: 1 / 30 };
    } finally {
      closed++;
    }
  });
  const first = await cursor.at(0);
  expect(await cursor.at(0.01)).toBe(first);
  expect((await cursor.at(1 / 30))?.timestamp).toBe(1 / 30);
  expect((await cursor.at(0.11))?.timestamp).toBe(0.1);
  expect(opened).toBe(1);
  await cursor.dispose();
  expect(closed).toBe(1);
});
test("backward and distant seeks discard the old stream and do not replay intervening frames", async () => {
  const starts: number[] = [];
  let closed = 0;
  const cursor = new FrameCursor(async function* (time) {
    starts.push(time);
    try {
      for (let i = Math.floor(time * 30); i < 600; i++)
        yield { timestamp: i / 30, duration: 1 / 30 };
    } finally {
      closed++;
    }
  });
  await cursor.at(3);
  await cursor.at(3.1);
  await cursor.at(1);
  await cursor.at(9);
  expect(starts).toEqual([3, 1, 9]);
  expect(closed).toBe(2);
  await cursor.dispose();
  expect(closed).toBe(3);
});
test("a ready presentation frame does not wait for the following decode", async () => {
  let release!: () => void;
  const waiting = new Promise<void>((resolve) => {
    release = resolve;
  });
  const cursor = new FrameCursor(async function* () {
    yield { timestamp: 0, duration: 1 };
    yield { timestamp: 1, duration: 1 };
    await waiting;
    yield { timestamp: 2, duration: 1 };
  });
  await cursor.at(0);
  expect((await cursor.at(1))?.timestamp).toBe(1);
  release();
  expect((await cursor.at(2))?.timestamp).toBe(2);
  await cursor.dispose();
});
test("disposal during decoding never returns a late frame and closes the iterator", async () => {
  let decoding!: () => void;
  const started = new Promise<void>((resolve) => { decoding = resolve; });
  let release!: () => void;
  let closed = 0;
  const waiting = new Promise<void>((resolve) => {
    release = resolve;
  });
  const cursor = new FrameCursor(async function* () {
    try {
      decoding();
      await waiting;
      yield { timestamp: 0 };
      yield { timestamp: 1 };
    } finally {
      closed++;
    }
  });
  const request = cursor.at(0);
  await started;
  const disposed = cursor.dispose();
  release();
  expect(await request).toBeNull();
  await disposed;
  expect(closed).toBe(1);
  expect(await cursor.at(2)).toBeNull();
});

test("recent backward frames reuse bounded history; older seeks reopen the source", async () => {
  const starts: number[] = [];
  const cursor = new FrameCursor(async function* (time) {
    starts.push(time);
    for (let i = Math.floor(time * 30); i < 600; i++)
      yield { timestamp: i / 30, duration: 1 / 30 };
  }, 3);
  await cursor.at(3);
  for (let i = 91; i <= 96; i++) await cursor.at(i / 30);
  expect((await cursor.at(95 / 30))?.timestamp).toBe(95 / 30);
  expect((await cursor.at(93 / 30))?.timestamp).toBe(93 / 30);
  expect(starts).toEqual([3]);
  await cursor.at(92 / 30);
  expect(starts).toEqual([3, 92 / 30]);
  await cursor.dispose();
});

test("rapid seeks skip obsolete queued decodes and identical pending requests share work", async () => {
  let release!: () => void, decoding!: () => void;
  const gate = new Promise<void>((resolve) => { release = resolve; });
  const started = new Promise<void>((resolve) => { decoding = resolve; });
  const starts: number[] = [];
  const cursor = new FrameCursor(async function* (time) {
    starts.push(time);
    decoding();
    await gate;
    yield { timestamp: time, duration: 1 / 30 };
    yield { timestamp: time + 1 / 30, duration: 1 / 30 };
  });
  const first = cursor.at(0);
  expect(cursor.at(0)).toBe(first);
  await started;
  const skipped = [cursor.at(2), cursor.at(6), cursor.at(1)];
  const last = cursor.at(9);
  release();
  expect(await first).toBeNull();
  expect(await Promise.all(skipped)).toEqual([null, null, null]);
  expect((await last)?.timestamp).toBe(9);
  expect(starts).toEqual([0, 9]);
  await cursor.dispose();
});

test("a seek superseding initial decoding can move backward by less than one second", async () => {
  let release!: () => void, decoding!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const started = new Promise<void>(resolve => { decoding = resolve; });
  const cursor = new FrameCursor(async function* (time) {
    decoding();
    await gate;
    yield { timestamp: time, duration: 1 / 30 };
    yield { timestamp: time + 1 / 30, duration: 1 / 30 };
  });
  const old = cursor.at(9);
  await started;
  const latest = cursor.at(8.5);
  release();
  expect(await old).toBeNull();
  expect((await latest)?.timestamp).toBe(8.5);
  await cursor.dispose();
});

test("releases evicted frames and decoder lookahead on seek and disposal", async () => {
  const released: number[] = [];
  const cursor = new FrameCursor(async function* (time) {
    for (let i = Math.floor(time); i < 20; i++)
      yield { timestamp: i, duration: 1 };
  }, 1, frame => released.push(frame.timestamp));

  await cursor.at(0);
  await cursor.at(1);
  await cursor.at(2);
  expect(released).toEqual([0]);
  await cursor.at(10);
  expect(released).toEqual([0, 1, 2, 3]);
  await cursor.dispose();
  expect(released).toEqual([0, 1, 2, 3, 10, 11]);
});

test("returns the first matching frame before the decoder lookahead completes", async () => {
  let finish!: () => void;
  const lookahead = new Promise<void>(resolve => { finish = resolve; });
  const cursor = new FrameCursor(async function* () {
    yield { timestamp: 0, duration: 1 };
    await lookahead;
    yield { timestamp: 1, duration: 1 };
  });
  try {
    const current = await Promise.race([
      cursor.at(0),
      new Promise<null>(resolve => setTimeout(() => resolve(null), 50)),
    ]);
    expect(current?.timestamp).toBe(0);
  } finally {
    finish();
    await cursor.dispose();
  }
});
