import { bonkScene } from "./bonk.ts";
import { chopScene } from "./chop.ts";
import { flushScene } from "./flush.ts";
import { gulpScene } from "./gulp.ts";
import { pianoScene } from "./piano.ts";
import type { Pair } from "./rogues.ts";
import type { Scene } from "./scene.ts";
import { teaScene } from "./tea.ts";

const murders = [bonkScene, gulpScene, chopScene, flushScene, pianoScene, teaScene];

export function murderScene(pair: Pair, luck: number): Scene {
  const compose = murders[Math.floor(luck * murders.length)] ?? bonkScene;
  return { ...compose(pair), isMurder: true };
}
