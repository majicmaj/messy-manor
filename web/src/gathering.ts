import { element, type Child } from "./dom.ts";
import { hasWon } from "./drama.ts";
import type { Hud, HudPerson, Screen } from "./hud-model.ts";
import { leaveButton, type Perform } from "./hud-sections.ts";
import { invitation } from "./inviting.ts";
import { Deed } from "./deeds.ts";
import { MOST_PEOPLE, partyRow } from "./party-row.ts";
import { Picture, picture, pictureButton } from "./pictures.ts";
import type { Party } from "./visiting.ts";

export type Gathering = Pick<
  Hud,
  "screen" | "headline" | "news" | "seat" | "host" | "murderer" | "people" | "can_vote"
> & {
  aimedAt: number | null;
};

export interface GatheringTools {
  party: Party | null;
  perform: Perform;
  aim: (seat: number) => void;
  rename: () => void;
}

export function buildGathering(gathering: Gathering | null, tools: GatheringTools): Child[] {
  if (!gathering) return [];
  const { screen } = gathering;
  const isBetweenGames = screen === "lobby" || screen === "over";
  return [
    titleOf(gathering),
    isBetweenGames ? leaveButton(tools.party) : null,
    newsRow(gathering),
    peopleGrid(gathering, tools),
    inviteFriends(screen, tools.party),
    ...gatheringFooter(gathering, tools),
  ];
}

function titleOf(gathering: Gathering): Child {
  if (gathering.screen === "lobby") return element("h1", "", "Messy Manor");
  if (gathering.screen !== "over") return null;
  return hasWon(gathering) ? element("h1", "", "Won!") : element("h1", "danger", "Lost!");
}

function inviteFriends(screen: Screen, party: Party | null): Child {
  return party && screen === "lobby" ? invitation(party.link) : null;
}

function newsRow({ headline, news }: Gathering): Child {
  const [first, victim] = news;
  if (first === undefined) return null;
  const cause = picture(headline === "bell" ? Picture.Bell : Picture.Body);
  return element("div", "news", picture(first), cause, victim === undefined ? null : picture(victim, "dead"));
}

function peopleGrid(gathering: Gathering, tools: GatheringTools): Child {
  return element(
    "div",
    "people",
    ...gathering.people.map((person) => personTile(person, gathering, tools)),
    ...openPlaces(gathering),
  );
}

function openPlaces({ screen, people }: Gathering): Child[] {
  if (screen !== "lobby") return [];
  return Array.from({ length: MOST_PEOPLE - people.length }, (_, index) =>
    element("div", "place", element("div", "round tile open", picture(people.length + index))),
  );
}

function personTile(person: HudPerson, gathering: Gathering, tools: GatheringTools): HTMLElement {
  const { seat, dead } = person;
  const isAimedAt = gathering.aimedAt === seat;
  const isBot = isBotIn(gathering.screen, person);
  const tile = pictureButton(picture(seat, dead ? "dead" : ""), {
    name: `${isBot ? "Bot" : "Guest"} ${seat + 1}`,
    className: tileClass(person, gathering, isAimedAt),
    isEnabled: canRename(person, gathering, tools) || canAccuse(person, gathering),
    press: () => pressTile(person, gathering, tools),
  });
  tile.append(...tileMarks(person, isAimedAt));
  if (isBot) tile.append(picture(Picture.Robot, "mark"));
  return gathering.screen === "lobby" ? namedPlace(tile, person, canRename(person, gathering, tools)) : tile;
}

function namedPlace(tile: HTMLElement, { name }: HudPerson, isYours: boolean): HTMLElement {
  return element("div", "place", tile, element("span", "name", name || (isYours ? "Name?" : "")));
}

function canRename({ seat }: HudPerson, gathering: Gathering, { party }: GatheringTools): boolean {
  return gathering.screen === "lobby" && seat === gathering.seat && party !== null;
}

function canAccuse({ seat, dead }: HudPerson, gathering: Gathering): boolean {
  return gathering.can_vote && !dead && seat !== gathering.seat;
}

function pressTile({ seat }: HudPerson, { screen, aimedAt }: Gathering, tools: GatheringTools): void {
  if (screen === "lobby") tools.rename();
  else if (aimedAt === seat) tools.perform(Deed.Accuse, seat);
  else tools.aim(seat);
}

function isBotIn(screen: Screen, { company }: HudPerson): boolean {
  return screen === "lobby" && company === "bot";
}

function tileMarks({ murderer, voted, votes }: HudPerson, isAimedAt: boolean): Node[] {
  const marks: Node[] = [element("span", "votes", ...Array.from({ length: votes }, () => element("i", "")))];
  if (voted) marks.push(element("b", "voted", "✓"));
  if (isAimedAt) marks.push(picture(Picture.Hand, "mark"));
  else if (murderer) marks.push(picture(Picture.Knife, "mark"));
  return marks;
}

function tileClass(person: HudPerson, { screen, seat }: Gathering, isAimedAt: boolean): string {
  const states = [person.seat === seat && "you", screen === "lobby" && person.company, isAimedAt && "aimed"];
  return ["tile", ...states.filter(Boolean)].join(" ");
}

function gatheringFooter(gathering: Gathering, { perform }: GatheringTools): Child[] {
  const { screen, can_vote } = gathering;
  if (screen === "meeting") {
    const skip = { name: "Accuse nobody", className: "wide", isEnabled: can_vote, press: () => perform(Deed.Abstain) };
    return [element("div", "progress clock"), pictureButton("Skip", skip)];
  }
  return [partyRow(gathering, perform)];
}
