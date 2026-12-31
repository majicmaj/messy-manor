import { build } from "esbuild";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { foleyFolder, minifiedStyles, playedTakes, tapes } from "./sounds.mjs";
import { squeezedShaders } from "./squeezing.mjs";
import { projectRoot } from "./toolchain.mjs";

const PRELOAD = /<link rel="preload"[^>]*>/;

async function bundle(entry, names) {
  const define = Object.fromEntries(Object.entries(names).map(([name, value]) => [name, JSON.stringify(value)]));
  const { outputFiles } = await build({
    entryPoints: [join(projectRoot, entry)],
    bundle: true,
    minify: true,
    format: "esm",
    target: "safari16",
    write: false,
    plugins: [squeezedShaders, minifiedStyles],
    define,
  });
  return outputFiles[0].text.trim();
}

export async function buildKeeper(siteFolder, page, { GAME_FILE, SOUND_FILE }) {
  const recordings = playedTakes().map((name) => `/${foleyFolder()}/${name}`);
  const PROVISIONS = [GAME_FILE, SOUND_FILE, ...recordings];
  const edition = createHash("sha256").update(page).update(PROVISIONS.join()).digest("hex").slice(0, 12);
  const keeper = await bundle("offline/keeper.ts", { LARDER: `manor-${edition}`, GAME_FILE, PROVISIONS });
  writeFileSync(join(siteFolder, "keeper.js"), keeper);
}

export async function buildSingleFile(siteFolder, game, composePage) {
  const script = await bundle("web/src/main.ts", {
    GAME_FILE: `data:application/wasm;base64,${game.toString("base64")}`,
    SOUND_FILE: "./sounds/band.ts",
    FOLEY_FOLDER: "",
    TAPES: tapes(),
    EDITION: "",
  });
  const page = (await composePage(script, "")).replace(PRELOAD, "");
  writeFileSync(join(siteFolder, "messy-manor.html"), page);
  console.log(`single file ${Math.round(page.length / 1024)} KB, opens without a server`);
}
