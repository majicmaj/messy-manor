import { build } from "esbuild";
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { foleyFolder, minifiedStyles, playedTakes, tapes } from "./sounds.mjs";
import { squeezedShaders } from "./squeezing.mjs";
import { projectRoot } from "./toolchain.mjs";

const NO_DOOR = "/none";
const PRELOAD = /<link rel="preload"[^>]*>/;

async function bundle(entry, names, external = []) {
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
    external,
  });
  return outputFiles[0].text.trim();
}

const digest = (content) => createHash("sha256").update(content).digest("hex").slice(0, 12);

export async function buildDoor(siteFolder, room, EDITION) {
  const ROOM_FILE = `/room-${digest(room)}.wasm`;
  const door = await bundle("web/src/nearby/door.ts", { ROOM_FILE, EDITION });
  const DOOR_FILE = `/door-${digest(door)}.js`;
  writeFileSync(join(siteFolder, ROOM_FILE), room);
  writeFileSync(join(siteFolder, DOOR_FILE), door);
  console.log("door", gzipSync(door, { level: 9 }).length, "gzipped bytes, fetched to play nearby");
  return { DOOR_FILE, ROOM_FILE };
}

export async function buildKeeper(siteFolder, page, { GAME_FILE, SOUND_FILE, DOOR_FILE, ROOM_FILE }) {
  const recordings = playedTakes().map((name) => `/${foleyFolder()}/${name}`);
  const PROVISIONS = [GAME_FILE, SOUND_FILE, DOOR_FILE, ROOM_FILE, ...recordings];
  const edition = digest(page + PROVISIONS.join());
  const keeper = await bundle("offline/keeper.ts", { LARDER: `manor-${edition}`, GAME_FILE, PROVISIONS });
  writeFileSync(join(siteFolder, "keeper.js"), keeper);
}

export async function buildSingleFile(siteFolder, game, composePage) {
  const names = {
    GAME_FILE: `data:application/wasm;base64,${game.toString("base64")}`,
    SOUND_FILE: "./sounds/band.ts",
    DOOR_FILE: NO_DOOR,
    FOLEY_FOLDER: "",
    TAPES: tapes(),
    EDITION: "",
  };
  const script = await bundle("web/src/main.ts", names, [NO_DOOR]);
  const page = (await composePage(script, "")).replace(PRELOAD, "");
  writeFileSync(join(siteFolder, "messy-manor.html"), page);
  console.log(`single file ${Math.round(page.length / 1024)} KB, opens without a server`);
}
