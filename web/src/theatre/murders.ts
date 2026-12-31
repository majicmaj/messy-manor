import { ambushScene } from "./ambush.ts";
import { pianoScene } from "./piano.ts";
import type { Pair } from "./rogues.ts";
import type { Scene } from "./scene.ts";
import { teaScene } from "./tea.ts";

const murders = [ambushScene, pianoScene, teaScene];

export function murderScene(pair: Pair, luck: number): Scene {
  const compose = murders[Math.floor(luck * murders.length)] ?? ambushScene;
  return { ...compose(pair), isMurder: true };
}
