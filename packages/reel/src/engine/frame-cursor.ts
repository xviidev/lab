/** Bounded presentation history and one lookahead frame, with latest-seek priority. */
export class FrameCursor<T extends { timestamp: number; duration?: number }> {
  private iterator: AsyncGenerator<T> | null = null;
  private current: T | null = null;
  private next: T | null = null;
  private pending: Promise<void> | null = null;
  private error: unknown;
  private previousTime = -Infinity;
  private queue: Promise<unknown> = Promise.resolve();
  private disposed = false;
  private history: T[] = [];
  private revision = 0;
  private latest: { time: number; request: Promise<T | null> } | null = null;
  constructor(
    private create: (time: number) => AsyncGenerator<T>,
    private historySize = 0,
  ) {}
  at(time: number): Promise<T | null> {
    if (this.latest?.time === time) return this.latest.request;
    const revision = ++this.revision;
    const obsolete = () => this.disposed || revision !== this.revision;
    const request = this.queue.then(async () => {
      if (obsolete()) return null;
      const cached = [...this.history, ...(this.current ? [this.current] : [])];
      for (let i = 0; i < cached.length; i++) {
        const frame = cached[i]!;
        const end = cached[i + 1]?.timestamp ?? this.next?.timestamp ??
          frame.timestamp + (frame.duration ?? 0);
        if (time >= frame.timestamp - 1e-7 && time < end - 1e-7)
          return frame;
      }
      if (
        !this.iterator ||
        time < this.previousTime ||
        time - this.previousTime > 1
      ) {
        await this.pending;
        await this.iterator?.return(undefined);
        if (obsolete()) return null;
        this.history = [];
        this.error = undefined;
        this.iterator = this.create(time);
        this.previousTime = time;
        this.current = (await this.iterator.next()).value ?? null;
        this.next = (await this.iterator.next()).value ?? null;
      }
      if (obsolete()) return null;
      this.previousTime = time;
      if (
        this.pending &&
        this.current &&
        time >= this.current.timestamp + (this.current.duration ?? 0) - 1e-7
      )
        await this.pending;
      if (this.error) throw this.error;
      while (
        !obsolete() &&
        this.next &&
        this.next.timestamp <= time + 1e-7
      ) {
        if (this.current && this.historySize > 0) {
          this.history.push(this.current);
          if (this.history.length > this.historySize) this.history.shift();
        }
        this.current = this.next;
        this.next = null;
        this.prefetch();
        if (
          time >=
          this.current.timestamp + (this.current.duration ?? 0) - 1e-7
        )
          await this.pending;
        if (this.error) throw this.error;
      }
      return !obsolete() &&
        this.current &&
        this.current.timestamp <= time + 1e-7
        ? this.current
        : null;
    });
    this.queue = request.catch(() => {});
    this.latest = { time, request };
    void request.finally(() => {
      if (this.latest?.request === request) this.latest = null;
    }).catch(() => {});
    return request;
  }
  private prefetch() {
    const iterator = this.iterator!;
    const pending = iterator
      .next()
      .then((result) => {
        if (!this.disposed && this.iterator === iterator)
          this.next = result.value ?? null;
      })
      .catch((error) => {
        this.error = error;
      })
      .finally(() => {
        if (this.pending === pending) this.pending = null;
      });
    this.pending = pending;
  }
  dispose() {
    this.disposed = true;
    this.latest = null;
    return this.queue
      .then(async () => {
        await this.pending;
        await this.iterator?.return(undefined);
        this.iterator = null;
        this.current = null;
        this.next = null;
        this.history = [];
      })
      .catch(() => {});
  }
}
