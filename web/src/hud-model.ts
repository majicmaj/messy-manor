export type Screen = "lobby" | "roaming" | "meeting" | "verdict" | "over";
export type Headline = "" | "bell" | "body" | "nobody" | "guilty" | "innocent" | "household" | "murderers";

export type Company = "bot" | "present" | "away" | "nobody";

export interface HudPerson {
  seat: number;
  dead: boolean;
  voted: boolean;
  votes: number;
  accused: number | null;
  murderer: boolean;
  company: Company;
  name: string;
}

export interface Hud {
  screen: Screen;
  headline: Headline;
  news: number[];
  peril: "" | "dark" | "fire";
  peril_seconds: number;
  seat: number;
  host: number | null;
  murderer: boolean;
  alive: boolean;
  killer: number | null;
  tidiness: number;
  hiding: boolean;
  busy: boolean;
  chores_done: number;
  chores_total: number;
  steps_done: number;
  pastime: string;
  floor: "wood" | "carpet" | "grass";
  closed_doors: number;
  dark_lamps: number;
  falls: number;
  opportunity: "" | "work" | "bell" | "panel" | "door" | "lamp";
  can_report: boolean;
  can_strike: boolean;
  strike_seconds: number;
  can_sabotage: boolean;
  can_wail: boolean;
  wails: number;
  can_vote: boolean;
  accuses: number | null;
  time_left: number;
  people: HudPerson[];
}

export function hasWon({ headline, murderer }: Pick<Hud, "headline" | "murderer">): boolean {
  return murderer === (headline === "murderers");
}
