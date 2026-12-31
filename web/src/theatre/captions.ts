import { element, type Child } from "../dom.ts";
import { hasWon, type Headline, type Hud } from "../hud-model.ts";
import { picture } from "../pictures.ts";

interface Ballot {
  seat: number;
  accused: number | null;
}

interface Verdict {
  headline: Headline;
  ballots: Ballot[];
  banished: number | null;
}

interface Captions {
  verdict: Verdict | null;
  ending: "Won!" | "Lost!" | null;
}

const verdictWords: Partial<Record<Headline, string>> = {
  nobody: "Nobody",
  guilty: "Guilty!",
  innocent: "Innocent!",
};

const endingOf = (hud: Hud): Captions["ending"] => (hasWon(hud) ? "Won!" : "Lost!");

export function captionsOf(hud: Hud): Captions {
  const { screen, headline, news, people } = hud;
  const ballots = people.filter(({ dead }) => !dead).map(({ seat, accused }) => ({ seat, accused }));
  return {
    verdict: screen === "verdict" ? { headline, ballots, banished: news[0] ?? null } : null,
    ending: screen === "over" ? endingOf(hud) : null,
  };
}

export function buildCaptions({ verdict, ending }: Captions): Child[] {
  return [
    verdict && tallyOf(verdict),
    verdict && wordOf(verdict),
    ending && element("h1", `ending ${ending === "Won!" ? "won" : "lost"}`, ending),
  ];
}

export function buildReward(steps: number): Child[] {
  return steps > 0 ? [element("b", "tick", "✓")] : [];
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

function wordOf({ headline }: Verdict): Child {
  return element("h1", `sentence ${headline}`, verdictWords[headline] ?? "");
}
