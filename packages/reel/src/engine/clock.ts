/** Wall-clock playback: decode delays never accumulate into timeline time. */
export class PlaybackClock {
  private frame = 0;
  private origin = 0;
  private position = 0;
  constructor(
    private tick: (time: number, ended: boolean) => void,
    private duration: () => number,
    private now: () => number = () => performance.now() / 1000,
  ) {}
  seek(time: number) {
    this.position = Math.max(0, Math.min(time, this.duration()));
    this.origin = this.now();
    this.tick(this.position, false);
  }
  play(time: number) {
    this.pause();
    this.seek(time >= this.duration() ? 0 : time);
    const step = () => {
      const time = this.position + this.now() - this.origin;
      const end = this.duration();
      this.tick(Math.min(time, end), time >= end);
      if (time < end) this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }
  pause() {
    cancelAnimationFrame(this.frame);
  }
}
