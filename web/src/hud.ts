import { Section } from "./dom.ts";
import { DramaView } from "./drama.ts";
import { buildGathering } from "./gathering.ts";
import type { Hud } from "./hud-model.ts";
import { buildActions, buildSplash, buildStatus, type Perform } from "./hud-sections.ts";
import { buildParade, deservesParade } from "./parade.ts";
import { NameCard } from "./name-card.ts";
import type { Party } from "./visiting.ts";

export class HudView {
  private readonly splash: Section;
  private readonly drama: DramaView;
  private readonly parade: Section;
  private readonly status: Section;
  private readonly actions: Section;
  private readonly gathering: Section;
  private readonly party: Party | null;
  private readonly nameCard: NameCard;
  private readonly perform: Perform;
  private aimedAt: number | null = null;

  constructor(root: HTMLElement, party: Party | null, perform: Perform) {
    this.nameCard = new NameCard(root, party);
    this.party = party;
    this.perform = perform;
    this.splash = new Section(root, "splash");
    this.parade = new Section(root, "parade");
    this.status = new Section(root, "status");
    this.actions = new Section(root, "actions");
    this.gathering = new Section(root, "gathering card");
    this.drama = new DramaView(root);
  }

  show(hud: Hud): void {
    if (!hud.can_vote) this.aimedAt = null;
    this.status.setVariable("--share", `${hud.tidiness}%`);
    this.status.setVariable("--seconds", hud.peril_seconds > 0 ? `"${hud.peril_seconds}"` : '""');
    this.actions.setVariable("--strike-wait", hud.strike_seconds > 0 ? `"${hud.strike_seconds}"` : '""');
    this.gathering.setVariable("--share", `${hud.time_left}%`);
    this.introduce(hud);
    this.showRoaming(hud);
    this.showGathering(hud);
    this.drama.show(hud);
  }

  private introduce({ screen, seat, murderer, alive }: Hud): void {
    this.splash.mark(screen);
    if (screen === "roaming") {
      this.splash.show({ seat, murderer, alive }, buildSplash);
      this.parade.show(deservesParade(), buildParade);
    }
    if (screen === "lobby" || screen === "over") {
      this.splash.show(null, buildSplash);
      this.parade.show(false, buildParade);
    }
  }

  private showRoaming(hud: Hud): void {
    const { screen, chores_done, chores_total, peril, busy, murderer, alive, opportunity } = hud;
    const { can_report, can_strike, can_sabotage, can_wail, hiding } = hud;
    const isRoaming = screen === "roaming";
    this.status.show(isRoaming ? { chores_done, chores_total, peril, busy } : null, (content) =>
      buildStatus(content, this.party),
    );
    const abilities = { murderer, alive, opportunity, can_report, can_strike, can_sabotage, can_wail, hiding };
    this.actions.show(isRoaming && !busy ? abilities : null, (content) => buildActions(content, this.perform));
  }

  private showGathering(hud: Hud): void {
    const { screen, headline, news, seat, host, murderer, people, can_vote } = hud;
    const { aimedAt, party, perform } = this;
    const aim = (target: number): void => {
      this.aimedAt = target;
      this.showGathering(hud);
    };
    this.gathering.mark(screen);
    if (screen !== "lobby") this.nameCard.close();
    this.gathering.show(
      screen === "roaming" || screen === "verdict"
        ? null
        : { screen, headline, news, seat, host, murderer, people, can_vote, aimedAt },
      (content) => buildGathering(content, { party, perform, aim, rename: () => this.nameCard.open() }),
    );
  }
}
