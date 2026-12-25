import { element, type Child } from "./dom.ts";
import type { Headline } from "./hud-model.ts";
import { Picture, picture } from "./pictures.ts";

export interface Blow {
  victim: number;
  killer: number;
}

interface Ballot {
  seat: number;
  accused: number | null;
}

interface Verdict {
  headline: Headline;
  ballots: Ballot[];
  banished: number | null;
}

interface Ending {
  isWon: boolean;
  isMurderous: boolean;
  winners: number[];
}

export interface Drama {
  blow: Blow | null;
  alarm: number[] | null;
  verdict: Verdict | null;
  ending: Ending | null;
}

const verdictWords: Partial<Record<Headline, string>> = {
  nobody: "Nobody",
  guilty: "Guilty!",
  innocent: "Innocent!",
};

export function buildScene({ blow, alarm, verdict, ending }: Drama): Child[] {
  return [
    ending && endingScene(ending),
    blow && murderScene(blow),
    alarm && alarmScene(alarm),
    verdict && verdictScene(verdict),
  ];
}

export function buildReward(steps: number): Child[] {
  return steps > 0 ? [element("b", "tick", "✓")] : [];
}

function murderScene({ victim, killer }: Blow): Child {
  return element(
    "div",
    "scene murder",
    picture(victim, "portrait victim"),
    element("div", "killer", picture(killer, "portrait"), picture(Picture.Knife, "blade")),
    element("div", "slash"),
  );
}

function alarmScene([caller = 0, victim]: number[]): Child {
  const isBell = victim === undefined;
  return element(
    "div",
    `alarm ${isBell ? "" : "grim"}`,
    picture(caller, "portrait"),
    picture(isBell ? Picture.Bell : Picture.Body, "portrait cause"),
    isBell ? null : picture(victim, "portrait dead"),
  );
}

function tallyOf({ ballots, banished }: Verdict): Child {
  let voters = 0;
  const pile = (accused: number | null, className: string, label: Child): Child => {
    const pictures = ballots.filter((ballot) => ballot.accused === accused).map(({ seat }) => picture(seat, "voter"));
    for (const voter of pictures) voter.style.setProperty("--place", String(voters++));
    return pictures.length > 0
      ? element("div", `suspect ${className}`, label, element("div", "pile", ...pictures))
      : null;
  };
  const suspects = ballots.map(({ seat }) => pile(seat, seat === banished ? "leader" : "", picture(seat)));
  return element("div", "tally card", ...suspects, pile(null, "skipped", "Skip"));
}

function exitOf(banished: number | null): Child {
  if (banished === null) return null;
  return element("div", "exit", picture(banished, "portrait leaver"), picture(Picture.Door, "portrait way-out"));
}

function verdictScene(verdict: Verdict): Child {
  const { headline, banished } = verdict;
  const word = element("h1", headline === "guilty" ? "" : "danger", verdictWords[headline] ?? "");
  return element("div", "trial", tallyOf(verdict), element("div", "sentence", exitOf(banished), word));
}

function endingScene({ isWon, isMurderous, winners }: Ending): Child {
  const line = winners.map((seat) => picture(seat, "winner"));
  return element(
    "div",
    `scene ending ${isWon ? "won" : "lost"}`,
    picture(isMurderous ? Picture.Knife : Picture.Broom, "portrait"),
    element("h1", isWon ? "" : "danger", isWon ? "Won!" : "Lost!"),
    element("div", "winners", ...line),
  );
}
