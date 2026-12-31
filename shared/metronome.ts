const TICK_MILLISECONDS = 1000 / 30;
const MOST_TICKS_AT_ONCE = 5;

export class Metronome {
  private readonly tick: () => void;
  private timer: ReturnType<typeof setInterval> | null = null;
  private nextTickAt = 0;

  constructor(tick: () => void) {
    this.tick = tick;
  }

  start(): void {
    if (this.timer !== null) return;
    this.nextTickAt = Date.now();
    this.timer = setInterval(() => this.catchUp(), TICK_MILLISECONDS);
  }

  stop(): void {
    if (this.timer !== null) clearInterval(this.timer);
    this.timer = null;
  }

  private catchUp(): void {
    const now = Date.now();
    this.nextTickAt = Math.max(this.nextTickAt, now - MOST_TICKS_AT_ONCE * TICK_MILLISECONDS);
    while (this.timer !== null && this.nextTickAt <= now) {
      this.nextTickAt += TICK_MILLISECONDS;
      this.tick();
    }
  }
}
