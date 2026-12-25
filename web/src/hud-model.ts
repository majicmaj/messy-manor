export type Screen = "lobby" | "roaming" | "meeting" | "verdict" | "over";

export interface HudChore {
  hint: string;
  room: string;
  steps_done: number;
  step_count: number;
}

export interface HudPuzzle {
  title: string;
  prompt: string;
  options: string[];
  percent: number;
}

export interface HudPerson {
  seat: number;
  name: string;
  color: number;
  dead: boolean;
  voted: boolean;
  votes: number;
  murderer: boolean;
}

export interface Hud {
  screen: Screen;
  title: string;
  subtitle: string;
  seat: number;
  murderer: boolean;
  alive: boolean;
  tidiness: number;
  blackout: boolean;
  chores: HudChore[];
  puzzle: HudPuzzle | null;
  use_label: string;
  can_report: boolean;
  can_strike: boolean;
  strike_seconds: number;
  can_cut_lights: boolean;
  can_vote: boolean;
  seconds_left: number;
  people: HudPerson[];
}
