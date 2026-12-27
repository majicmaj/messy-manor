import { mkdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { encode, mix } from "./foley/mixing.mjs";
import { loudness } from "./foley/loudness.mjs";
import { scores } from "./foley/scores.mjs";
import { collect } from "./foley/shelf.mjs";
import { projectRoot } from "./toolchain.mjs";

const folder = join(projectRoot, "web/foley");
const wanted = process.argv.slice(2);

async function perform(cue, take, { layers, ...settings }) {
  const placed = await Promise.all(layers.map(async (layer) => ({ ...layer, path: await collect(layer.file) })));
  const path = join(folder, cue + "-" + take + ".mp3");
  const samples = mix({ layers: placed, loud: loudness[cue], ...settings });
  encode(samples, path);
  return [cue, take, (samples.length / 44100).toFixed(2) + "s", statSync(path).size].join(" ");
}

mkdirSync(folder, { recursive: true });
for (const [cue, [first, second]] of Object.entries(scores)) {
  if (wanted.length && !wanted.includes(cue)) continue;
  console.log(await perform(cue, "a", first));
  console.log(await perform(cue, "b", second));
}
