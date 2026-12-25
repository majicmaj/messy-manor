import { Section } from "./dom.ts";
import type { Hud } from "./hud-model.ts";
import { buildActions, buildGathering, buildNotes, buildPuzzle, type Perform } from "./hud-sections.ts";

export class HudView {
  private readonly notes: Section;
  private readonly puzzle: Section;
  private readonly actions: Section;
  private readonly gathering: Section;
  private readonly room: string | null;
  private readonly perform: Perform;

  constructor(root: HTMLElement, room: string | null, perform: Perform) {
    this.room = room;
    this.perform = perform;
    this.notes = new Section(root, "notes");
    this.puzzle = new Section(root, "puzzle card");
    this.actions = new Section(root, "actions");
    this.gathering = new Section(root, "gathering card");
  }

  show(hud: Hud): void {
    const { screen, title, subtitle, seat, murderer, alive, blackout, chores, people, can_vote } = hud;
    const { use_label, can_report, can_strike, can_cut_lights, puzzle } = hud;
    const { room, perform } = this;
    const isRoaming = screen === "roaming";
    this.notes.setVariable("--progress", `${hud.tidiness}%`);
    this.puzzle.setVariable("--progress", `${puzzle?.percent ?? 0}%`);
    this.actions.setVariable("--strike-wait", hud.strike_seconds > 0 ? `"${hud.strike_seconds}"` : '"Q"');
    this.gathering.setVariable("--countdown", `"${hud.seconds_left} seconds"`);
    this.notes.show(isRoaming ? { title, subtitle, chores, murderer, blackout } : null, buildNotes);
    this.puzzle.show(puzzle && { title: puzzle.title, prompt: puzzle.prompt, options: puzzle.options }, (content) =>
      buildPuzzle(content, perform),
    );
    this.actions.show(
      isRoaming ? { murderer, alive, use_label, can_report, can_strike, can_cut_lights } : null,
      (content) => buildActions(content, perform),
    );
    this.gathering.show(isRoaming ? null : { screen, title, subtitle, seat, people, can_vote, room }, (content) =>
      buildGathering(content, perform),
    );
  }
}
