export type MediaJobStatus = {
  phase: "checking" | "queued" | "working" | "ready" | "cancelled" | "error";
  progress: number;
  message?: string;
};
type Dependencies = {
  read: (id: string) => Promise<unknown>;
  run: (projectId: string, id: string, signal: AbortSignal, progress: (value: number) => void) => Promise<unknown>;
};

/** One media job at a time, owned by the open project rather than a tool panel. */
export class MediaJobQueue {
  private states: Record<string, MediaJobStatus> = {};
  private queue: string[] = [];
  private active: { id: string; controller: AbortController } | null = null;
  private disposed = false;
  private paused = false;
  constructor(
    private projectId: string,
    private changed: (states: Record<string, MediaJobStatus>) => void,
    private ready: () => void,
    private starting: () => void,
    private dependencies: Dependencies,
  ) {}
  async add(ids: string[]) {
    if (this.disposed) return;
    const fresh = ids.filter(id => !this.states[id]);
    for (const id of fresh) this.states[id] = { phase: "checking", progress: 0 };
    this.emit();
    await Promise.all(fresh.map(async id => {
      try {
        const cached = await this.dependencies.read(id);
        if (this.disposed || this.states[id]?.phase !== "checking") return;
        this.states[id] = { phase: cached ? "ready" : "queued", progress: cached ? 100 : 0 };
        if (cached) this.ready();
        else this.queue.push(id);
      } catch {
        if (!this.disposed && this.states[id]?.phase === "checking")
          this.states[id] = { phase: "error", progress: 0, message: "Cache preview tidak dapat dibaca." };
      }
    }));
    if (!this.disposed) { this.emit(); void this.pump(); }
  }
  cancel(id: string) {
    if (!this.states[id] || this.states[id].phase === "ready") return;
    this.queue = this.queue.filter(queued => queued !== id);
    this.states[id] = { phase: "cancelled", progress: 0 };
    if (this.active?.id === id) this.active.controller.abort();
    this.emit();
  }
  reset(id: string) {
    if (this.disposed) return;
    this.queue = this.queue.filter(queued => queued !== id);
    if (this.active?.id === id) this.active.controller.abort();
    this.states[id] = { phase: "cancelled", progress: 0 };
    this.emit();
  }
  setPaused(paused: boolean) {
    if (this.paused === paused || this.disposed) return;
    this.paused = paused;
    if (paused && this.active && this.states[this.active.id]?.phase === "working") {
      const id = this.active.id;
      this.active.controller.abort();
      this.states[id] = { phase: "queued", progress: 0 };
      this.queue.unshift(id);
      this.emit();
    }
    if (!paused) void this.pump();
  }
  retain(ids: ReadonlySet<string>) {
    this.queue = this.queue.filter(id => ids.has(id));
    for (const id of Object.keys(this.states)) {
      if (ids.has(id)) continue;
      if (this.active?.id === id) this.active.controller.abort();
      delete this.states[id];
    }
    this.emit();
  }
  retry(id: string) {
    if (this.disposed || !["error", "cancelled"].includes(this.states[id]?.phase ?? "")) return;
    this.states[id] = { phase: "queued", progress: 0 };
    this.queue.push(id);
    this.emit();
    void this.pump();
  }
  private emit() { if (!this.disposed) this.changed({ ...this.states }); }
  private async pump() {
    if (this.active || this.disposed || this.paused) return;
    while (this.queue.length && !this.disposed && !this.paused) {
      const id = this.queue.shift()!;
      if (this.states[id]?.phase !== "queued") continue;
      const controller = new AbortController();
      this.active = { id, controller };
      this.states[id] = { phase: "working", progress: 0 };
      this.starting(); this.emit();
      try {
        await this.dependencies.run(this.projectId, id, controller.signal, progress => {
          if (this.disposed || controller.signal.aborted) return;
          this.states[id] = { phase: "working", progress }; this.emit();
        });
        if (!this.disposed && !controller.signal.aborted) {
          this.states[id] = { phase: "ready", progress: 100 }; this.ready();
        }
      } catch (error) {
        if (!this.disposed && !controller.signal.aborted)
          this.states[id] = { phase: "error", progress: 0,
            message: error instanceof Error ? error.message : "Preview ringan gagal dibuat." };
      } finally {
        this.active = null; this.emit();
      }
    }
  }
  dispose() {
    this.disposed = true;
    this.active?.controller.abort();
    this.queue = [];
  }
}
