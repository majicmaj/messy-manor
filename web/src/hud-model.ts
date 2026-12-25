export type Screen = "lobby" | "roaming" | "meeting" | "verdict" | "over";

export interface HudChore {
  hint: string;
  room: string;
  steps_done: number;
  step_count: number;
}

export interface HudPerson {
  seat: number;
  name: string;
  color: number;
  dead: boolean;
  voted: boolean;
  votes: number;
  murderer: boolean;
  seen: string;
  bot: boolean;
}

export interface Hud {
  screen: Screen;
  title: string;
  subtitle: string;
  alert: string;
  seat: number;
  murderer: boolean;
  alive: boolean;
  tidiness: number;
  hiding: boolean;
  chores: HudChore[];
  use_label: string;
  can_report: boolean;
  can_strike: boolean;
  strike_seconds: number;
  can_sabotage: boolean;
  can_vote: boolean;
  seconds_left: number;
  people: HudPerson[];
}
