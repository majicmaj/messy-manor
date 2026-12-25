import { Section } from "./dom.ts";
import { buildReward, buildScene, type Blow, type Drama } from "./drama-scenes.ts";
import type { Hud } from "./hud-model.ts";

export function hasWon({ headline, murderer }: Pick<Hud, "headline" | "murderer">): boolean {
  return murderer === (headline === "murderers");
}

export class DramaView {
  private readonly stage: Section;
  private readonly reward: Section;
  private previous: Hud | null = null;
  private blow: Blow | null = null;

  constructor(root: HTMLElement) {
    this.stage = new Section(root, "drama");
    this.reward = new Section(root, "reward");
  }

  show(hud: Hud): void {
    const { previous } = this;
    this.previous = hud;
    if (hud.screen !== previous?.screen) this.blow = null;
    if (previous?.alive && !hud.alive && hud.killer !== null) this.blow = { victim: hud.seat, killer: hud.killer };
    this.stage.mark(this.blow ? "after-blow" : "");
    this.stage.show(dramaOf(hud, this.blow), buildScene);
    if (previous && hud.steps_done !== previous.steps_done) {
      this.reward.show(hud.steps_done > previous.steps_done ? hud.steps_done : 0, buildReward);
    }
  }
}

function dramaOf(hud: Hud, blow: Blow | null): Drama {
  const { screen, headline, news, people } = hud;
  const ballots = people.filter(({ dead }) => !dead).map(({ seat, accused }) => ({ seat, accused }));
  const winners = people.filter(({ murderer }) => murderer === (headline === "murderers")).map(({ seat }) => seat);
  return {
    blow,
    alarm: screen === "meeting" ? news : null,
    verdict: screen === "verdict" ? { headline, ballots, banished: news[0] ?? null } : null,
    ending: screen === "over" ? { isWon: hasWon(hud), isMurderous: headline === "murderers", winners } : null,
  };
}
