import { chores } from "./chores.ts";
import { house } from "./house.ts";
import { drama } from "./drama.ts";
import { knock, pluck, type Pair } from "./voices.ts";

const controls = { tap: [knock(0, 551, 1, 82), pluck(0, 740, 105)] } satisfies Record<string, Pair>;
export const groups = { "Around the house": house, Drama: drama, Chores: chores, Interface: controls };
const recipes = { ...house, ...drama, ...chores, ...controls };
export type Cue = keyof typeof recipes;
export type Take = "A" | "B";
export const cues = Object.keys(recipes) as Cue[];
export function recipe(cue: Cue): Pair {
  return recipes[cue];
}
