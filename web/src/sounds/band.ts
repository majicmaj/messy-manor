import type { Screen } from "../hud-model.ts";
import type { Manor } from "../manor.ts";
import { Parade } from "../parade.ts";
import { cues, type Cue } from "./catalog.ts";
import { cuesBetween, loopsDuring, noteSpeed, stepCue, type Moment } from "./hearing.ts";
import { SoundBox, type Stop } from "./index.ts";
import { MuteButton } from "./mute.ts";

const strideTiles = 1.3;
const leapTiles = 1;
const lingerMilliseconds = 220;
const ghostDelayMilliseconds = 2100;
const exitDelayMilliseconds = 3700;
const volumes: Partial<Record<Cue, number>> = {
  "step-wood": 0.45,
  "step-carpet": 0.45,
  "step-grass": 0.45,
  "fire-alarm": 0.35,
  vacuum: 0.5,
  mower: 0.5,
  "fire-crackle": 0.6,
  tap: 0.6,
};

class Band {
  private readonly box = new SoundBox();
  private readonly loops = new Map<Cue, Stop>();
  private readonly manor: Manor;
  private readonly mute: MuteButton;
  private readonly parade: Parade;
  private before: Moment | null = null;
  private walked = 0;
  private progressedAt = -Infinity;
  private isOpen = false;

  constructor(manor: Manor, overlay: HTMLElement) {
    this.manor = manor;
    this.mute = new MuteButton(overlay);
    this.parade = new Parade(overlay);
    if (navigator.userActivation?.hasBeenActive) this.open();
    for (const gesture of ["pointerup", "keydown", "click"]) addEventListener(gesture, () => this.open(), true);
    addEventListener("click", ({ target }) => {
      if (target instanceof Element && target.closest("button")) this.play("tap");
    });
    document.addEventListener("visibilitychange", () => this.box.pause(document.hidden));
  }

  readonly listen = (time: number): void => {
    requestAnimationFrame(this.listen);
    const { hud } = this.manor;
    if (!hud) return;
    if (hud !== this.before?.hud) this.lookAround(hud.screen);
    const now = { hud, work: this.manor.fingerwork() };
    const before = this.before ?? now;
    this.before = now;
    if (now.work.gauge > before.work.gauge + 0.0005) this.progressedAt = time;
    this.tread(before, now);
    for (const cue of cuesBetween(before, now)) this.cueUp(cue, now);
    if (before.hud.alive && !hud.alive) this.playLater("ghost", ghostDelayMilliseconds);
    this.hum(loopsDuring(now, time - this.progressedAt < lingerMilliseconds));
  };

  private lookAround(screen: Screen): void {
    this.mute.makeRoom(screen === "meeting");
    this.parade.follow(screen);
  }

  private open(): void {
    this.box.unlock();
    if (this.isOpen) return;
    this.isOpen = true;
    void this.rehearse();
  }

  private async rehearse(): Promise<void> {
    for (const cue of cues) await this.box.prepare(cue).catch(() => null);
  }

  private play(cue: Cue, speed?: number): void {
    if (this.isOpen && !this.mute.isQuiet) this.box.play(cue, { volume: volumes[cue] ?? 1, speed });
  }

  private playLater(cue: Cue, delay: number): void {
    setTimeout(() => this.play(cue), delay);
  }

  private cueUp(cue: Cue, { work }: Moment): void {
    if (cue === "ejected") this.playLater(cue, exitDelayMilliseconds);
    else if (cue === "piano-note") this.play(cue, noteSpeed(work));
    else this.play(cue);
  }

  private tread(before: Moment, now: Moment): void {
    const cue = stepCue(now.hud);
    const distance = Math.hypot(now.work.eyeX - before.work.eyeX, now.work.eyeY - before.work.eyeY);
    if (!cue || distance > leapTiles) return;
    this.walked += distance;
    if (this.walked < strideTiles) return;
    this.walked = 0;
    this.play(cue);
  }

  private hum(wanted: Cue[]): void {
    const playing = this.isOpen && !this.mute.isQuiet ? wanted : [];
    for (const cue of this.loops.keys()) {
      if (!playing.includes(cue)) this.hush(cue);
    }
    for (const cue of playing) {
      if (!this.loops.has(cue)) this.loops.set(cue, this.box.startLoop(cue, { volume: volumes[cue] ?? 0.8 }));
    }
  }

  private hush(cue: Cue): void {
    this.loops.get(cue)?.();
    this.loops.delete(cue);
  }
}

export function playAlong(manor: Manor, overlay: HTMLElement): void {
  requestAnimationFrame(new Band(manor, overlay).listen);
}
