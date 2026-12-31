import type { Cue } from "../sounds/catalog.ts";
import type { Stage } from "./stage.ts";

export interface Scene {
  seconds: number;
  wait?: number;
  isMurder?: boolean;
  cues: [number, Cue][];
  draw: (stage: Stage) => void;
}
