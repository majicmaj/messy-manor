import { Section } from "../dom.ts";
import type { Hud } from "../hud-model.ts";
import type { Manor } from "../manor.ts";
import type { Renderer, Show } from "../renderer.ts";
import type { Cue } from "../sounds/catalog.ts";
import { buildCaptions, buildReward, captionsOf } from "./captions.ts";
import { scenesBetween } from "./programme.ts";
import type { Scene } from "./scene.ts";
import { Stage } from "./stage.ts";
import dramaStyles from "./theatre.css";
import meetingStyles from "./meeting.css";
import pageantryStyles from "./pageantry.css";

const EARLIEST_SKIP_SECONDS = 0.6;

const styles = [dramaStyles, meetingStyles, pageantryStyles].join("");

export class Theatre {
  private readonly stage: Stage;
  private readonly overlay: HTMLElement;
  private readonly captions: Section;
  private readonly reward: Section;
  private readonly play: (cue: Cue) => void;
  private queue: Scene[] = [];
  private startedAt = 0;
  private playedCues = 0;
  private before: Hud | null = null;

  constructor(manor: Manor, renderer: Renderer, overlay: HTMLElement, play: (cue: Cue) => void) {
    this.stage = new Stage(manor);
    this.overlay = overlay;
    this.play = play;
    document.head.append(Object.assign(document.createElement("style"), { textContent: styles }));
    this.captions = new Section(overlay, "drama");
    this.reward = new Section(overlay, "reward");
    renderer.show = (aspect) => this.perform(performance.now() / 1000, aspect);
    for (const gesture of ["pointerdown", "keydown"]) addEventListener(gesture, () => this.skip());
  }

  follow(hud: Hud): void {
    const { before } = this;
    this.before = hud;
    this.enqueue(scenesBetween(before, hud, Math.random()), hud.screen !== before?.screen);
    this.captions.show(captionsOf(hud), buildCaptions);
    if (before && hud.steps_done !== before.steps_done) {
      this.reward.show(hud.steps_done > before.steps_done ? hud.steps_done : 0, buildReward);
    }
  }

  private enqueue(scenes: Scene[], isNewScreen: boolean): void {
    const isMurderShowing = this.queue[0]?.isMurder ?? false;
    if (isNewScreen && !isMurderShowing) this.queue = [];
    if (scenes.length === 0) return;
    if (this.queue.length === 0) this.raiseCurtain();
    this.queue = [...this.queue.slice(0, 1), ...scenes];
  }

  private raiseCurtain(): void {
    this.startedAt = performance.now() / 1000;
    this.playedCues = 0;
  }

  private skip(): void {
    const [scene] = this.queue;
    const time = performance.now() / 1000 - this.startedAt - (scene?.wait ?? 0);
    if (scene && time > EARLIEST_SKIP_SECONDS) this.finishScene();
  }

  private finishScene(): void {
    this.queue.shift();
    this.raiseCurtain();
  }

  private perform(now: number, aspect: number): Show | null {
    const [scene] = this.queue;
    const time = now - this.startedAt - (scene?.wait ?? 0);
    if (scene && time > scene.seconds) this.finishScene();
    const isShowing = scene !== undefined && time >= 0 && time <= scene.seconds;
    this.overlay.toggleAttribute("data-showing", isShowing);
    this.overlay.toggleAttribute("data-dying", this.queue[0]?.isMurder ?? false);
    if (!isShowing) return null;
    this.cueSounds(scene, time);
    this.stage.open(time, aspect);
    scene.draw(this.stage);
    this.stage.frame();
    return this.stage.close();
  }

  private cueSounds({ cues }: Scene, time: number): void {
    for (const [moment, cue] of cues.slice(this.playedCues)) {
      if (time < moment) return;
      this.playedCues += 1;
      this.play(cue);
    }
  }
}
