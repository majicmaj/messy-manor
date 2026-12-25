import { element, type Child } from "./dom.ts";
import type { Headline, Hud, HudPerson, Screen } from "./hud-model.ts";
import { leaveButton, type Perform } from "./hud-sections.ts";
import { invitation } from "./inviting.ts";
import { Deed } from "./manor.ts";
import { Picture, picture, pictureButton } from "./pictures.ts";
import type { Party } from "./visiting.ts";

const FEWEST_PEOPLE = 4;
const MOST_PEOPLE = 12;

const words: Record<Headline, string> = {
  "": "Messy Manor",
  bell: "",
  body: "",
  nobody: "Nobody",
  guilty: "Guilty!",
  innocent: "Innocent!",
  household: "Spotless!",
  murderers: "Murder!",
};

export type Gathering = Pick<Hud, "screen" | "headline" | "news" | "seat" | "people" | "can_vote"> & {
  aimedAt: number | null;
};

export interface GatheringTools {
  party: Party | null;
  perform: Perform;
  aim: (seat: number) => void;
}

export function buildGathering(gathering: Gathering | null, tools: GatheringTools): Child[] {
  if (!gathering) return [];
  const { screen } = gathering;
  const isBetweenGames = screen === "lobby" || screen === "over";
  return [
    titleOf(gathering.headline),
    isBetweenGames ? leaveButton(tools.party) : null,
    newsRow(gathering),
    screen === "verdict" ? null : peopleGrid(gathering, tools),
    inviteFriends(screen, tools.party),
    ...gatheringFooter(gathering, tools),
  ];
}

function titleOf(headline: Headline): Child {
  const isGrim = headline === "guilty" || headline === "murderers";
  return words[headline] ? element("h1", isGrim ? "danger" : "", words[headline]) : null;
}

function inviteFriends(screen: Screen, party: Party | null): Child {
  return party && screen === "lobby" ? invitation(party.link) : null;
}

function newsRow({ screen, headline, news }: Gathering): Child {
  const [first, victim] = news;
  if (first === undefined) return null;
  if (screen === "verdict") return element("div", "news", picture(first, "portrait"));
  const cause = picture(headline === "bell" ? Picture.Bell : Picture.Body);
  return element("div", "news", picture(first), cause, victim === undefined ? null : picture(victim, "dead"));
}

function peopleGrid(gathering: Gathering, tools: GatheringTools): Child {
  return element("div", "people", ...gathering.people.map((person) => personTile(person, gathering, tools)));
}

function personTile(person: HudPerson, gathering: Gathering, { perform, aim }: GatheringTools): HTMLButtonElement {
  const { seat, dead } = person;
  const isAimedAt = gathering.aimedAt === seat;
  const tile = pictureButton(picture(seat, dead ? "dead" : ""), {
    name: `Guest ${seat + 1}`,
    className: tileClass(person, gathering, isAimedAt),
    isEnabled: gathering.can_vote && !dead && seat !== gathering.seat,
    press: () => (isAimedAt ? perform(Deed.Accuse, seat) : aim(seat)),
  });
  tile.append(...tileMarks(person, isAimedAt));
  return tile;
}

function tileMarks({ murderer, voted, votes }: HudPerson, isAimedAt: boolean): Node[] {
  const marks: Node[] = [element("span", "votes", ...Array.from({ length: votes }, () => element("i", "")))];
  if (voted) marks.push(element("b", "voted", "✓"));
  if (isAimedAt) marks.push(picture(Picture.Hand, "mark"));
  else if (murderer) marks.push(picture(Picture.Knife, "mark"));
  return marks;
}

function tileClass(person: HudPerson, { screen, seat }: Gathering, isAimedAt: boolean): string {
  const isAway = screen === "lobby" && person.bot;
  const states = [person.seat === seat && "you", isAway && "away", isAimedAt && "aimed"];
  return ["tile", ...states.filter(Boolean)].join(" ");
}

function gatheringFooter({ screen, can_vote, people }: Gathering, { perform }: GatheringTools): Child[] {
  if (screen === "meeting") {
    const skip = { name: "Accuse nobody", className: "wide", isEnabled: can_vote, press: () => perform(Deed.Abstain) };
    return [element("div", "progress clock"), pictureButton("Skip", skip)];
  }
  if (screen === "verdict") return [];
  const resize = (sign: string, name: string, size: number): Child =>
    pictureButton(sign, {
      name,
      isEnabled: size >= FEWEST_PEOPLE && size <= MOST_PEOPLE,
      press: () => perform(Deed.Invite, size),
    });
  const begin = { name: "Begin the evening", className: "primary wide", press: () => perform(Deed.Begin) };
  return [
    element(
      "div",
      "party",
      resize("−", "Smaller party", people.length - 1),
      resize("+", "Larger party", people.length + 1),
      pictureButton("Play", begin),
    ),
  ];
}
