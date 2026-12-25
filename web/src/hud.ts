import { Section } from "./dom.ts";
import type { Party } from "./visiting.ts";
import type { Hud } from "./hud-model.ts";
import { buildActions, buildGathering, buildNotes, type Perform } from "./hud-sections.ts";

export class HudView {
  private readonly notes: Section;
  private readonly actions: Section;
  private readonly gathering: Section;
  private readonly party: Party | null;
  private readonly perform: Perform;

  constructor(root: HTMLElement, party: Party | null, perform: Perform) {
    this.party = party;
    this.perform = perform;
    this.notes = new Section(root, "notes");
    this.actions = new Section(root, "actions");
    this.gathering = new Section(root, "gathering card");
  }

  show(hud: Hud): void {
    const { screen, title, subtitle, seat, murderer, alive, alert, chores, people, can_vote } = hud;
    const { use_label, can_report, can_strike, can_sabotage, hiding } = hud;
    const { party, perform } = this;
    const isRoaming = screen === "roaming";
    this.notes.setVariable("--progress", `${hud.tidiness}%`);
    this.actions.setVariable("--strike-wait", hud.strike_seconds > 0 ? `"${hud.strike_seconds}"` : '"Q"');
    this.gathering.setVariable("--countdown", `"${hud.seconds_left} seconds"`);
    this.notes.show(isRoaming ? { title, subtitle, chores, murderer, alert } : null, (content) =>
      buildNotes(content, party),
    );
    this.actions.show(
      isRoaming ? { murderer, alive, use_label, can_report, can_strike, can_sabotage, hiding } : null,
      (content) => buildActions(content, perform),
    );
    this.gathering.show(isRoaming ? null : { screen, title, subtitle, seat, people, can_vote }, (content) =>
      buildGathering(content, perform, party),
    );
  }
}
