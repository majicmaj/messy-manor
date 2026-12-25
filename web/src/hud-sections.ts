import { button, cssColor, element, type Child } from "./dom.ts";
import type { Hud, HudChore, HudPerson } from "./hud-model.ts";
import { invitation } from "./inviting.ts";
import type { Party } from "./visiting.ts";
import { Deed, type DeedCode } from "./manor.ts";

const FEWEST_PEOPLE = 4;
const MOST_PEOPLE = 12;

export type Perform = (deed: DeedCode, choice?: number) => void;

type Notes = Pick<Hud, "title" | "subtitle" | "chores" | "murderer" | "alert">;
type Abilities = Pick<
  Hud,
  "murderer" | "alive" | "use_label" | "can_report" | "can_strike" | "can_sabotage" | "hiding"
>;
type Gathering = Pick<Hud, "screen" | "title" | "subtitle" | "seat" | "people" | "can_vote">;

export function buildNotes(notes: Notes | null, party: Party | null): Child[] {
  if (!notes) return [];
  return [
    element("h1", notes.murderer ? "danger" : "", notes.title),
    element("p", notes.alert ? "alert" : "quiet", notes.alert || notes.subtitle),
    element("div", "progress"),
    element("ul", "chores", ...notes.chores.map(choreRow)),
    leaveButton(party),
  ];
}

export function buildActions(abilities: Abilities | null, perform: Perform): Child[] {
  if (!abilities) return [];
  const { murderer, alive, use_label, can_report } = abilities;
  return [
    ...(murderer && alive ? schemeButtons(abilities, perform) : []),
    alive ? button("Report  R", "", can_report, () => perform(Deed.Report)) : null,
    button(use_label ? `${use_label}  E` : "Use  E", "primary", use_label !== "", () => perform(Deed.Use)),
  ];
}

function schemeButtons(abilities: Abilities, perform: Perform): Child[] {
  const { can_strike, can_sabotage, hiding } = abilities;
  if (hiding) return [button("Crawl on  C", "danger", true, () => perform(Deed.Crawl))];
  return [
    button("Start a fire  G", "danger", can_sabotage, () => perform(Deed.StartFire)),
    button("Cut lights  F", "danger", can_sabotage, () => perform(Deed.CutLights)),
    button("Strike", "danger strike", can_strike, () => perform(Deed.Strike)),
  ];
}

export function buildGathering(gathering: Gathering | null, perform: Perform, party: Party | null): Child[] {
  if (!gathering) return [];
  const { screen, title, subtitle, people } = gathering;
  return [
    element("h1", "", title),
    element("p", "quiet", subtitle),
    party && screen === "lobby" ? invitation(party.link) : null,
    element("ul", "people", ...people.map((person) => personRow(person, gathering, perform))),
    ...gatheringFooter(gathering, perform),
    leaveButton(party),
  ];
}

function leaveButton(party: Party | null): Child {
  return party && button("Leave the manor", "plain", true, party.leave);
}

function gatheringFooter({ screen, can_vote, people }: Gathering, perform: Perform): Child[] {
  if (screen === "lobby" || screen === "over") {
    return [partySize(people.length, perform), button("Begin the evening", "primary", true, () => perform(Deed.Begin))];
  }
  return [
    can_vote ? button("Accuse nobody", "", true, () => perform(Deed.Abstain)) : null,
    element("p", "quiet countdown"),
  ];
}

function partySize(people: number, perform: Perform): HTMLDivElement {
  const fewer = button("−", "small", people > FEWEST_PEOPLE, () => perform(Deed.Invite, people - 1));
  const more = button("+", "small", people < MOST_PEOPLE, () => perform(Deed.Invite, people + 1));
  fewer.ariaLabel = "Smaller party";
  more.ariaLabel = "Larger party";
  return element("div", "party", element("span", "", `${people} people`), fewer, more);
}

function personRow(person: HudPerson, gathering: Gathering, perform: Perform): HTMLLIElement {
  const isYou = person.seat === gathering.seat;
  const canAccuse = gathering.can_vote && !person.dead && !isYou;
  const swatch = element("i", "swatch");
  swatch.style.background = cssColor(person.color);
  return element(
    "li",
    person.dead ? "gone" : "",
    swatch,
    personName(person, isYou),
    element("span", "quiet", gathering.screen === "lobby" ? lobbyStatus(person) : voteSummary(person)),
    canAccuse ? button("Accuse", "small", true, () => perform(Deed.Accuse, person.seat)) : null,
  );
}

function personName({ name, murderer, seen, dead }: HudPerson, isYou: boolean): HTMLSpanElement {
  const lastSeen = seen && !dead ? element("small", "quiet", seen) : null;
  return element("span", murderer ? "danger" : "", isYou ? `${name} (you)` : name, lastSeen);
}

function lobbyStatus({ bot }: HudPerson): string {
  return bot ? "bot" : "here";
}

function voteSummary(person: HudPerson): string {
  if (person.dead) return "dead";
  if (person.votes > 0) return person.votes === 1 ? "1 vote" : `${person.votes} votes`;
  return person.voted ? "voted" : "";
}

function choreRow(chore: HudChore): HTMLLIElement {
  const isDone = chore.steps_done >= chore.step_count;
  const steps = chore.step_count > 1 ? `${chore.steps_done}/${chore.step_count}` : "";
  return element(
    "li",
    isDone ? "done" : "",
    element("span", "room", isDone ? "Done" : chore.room),
    element("span", "", chore.hint),
    element("span", "quiet", steps),
  );
}
