import { build, transform } from "esbuild";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { buildDoor, buildKeeper, buildSingleFile } from "./offline.mjs";
import { buildBand, buildSounds } from "./sounds.mjs";
import { squeezedShaders } from "./squeezing.mjs";
import { projectRoot, runAside } from "./toolchain.mjs";

const DOWNLOAD_BUDGET_BYTES = 100 * 1024;
const styleSheets = ["base.css", "panels.css", "status.css", "gathering.css", "motion.css"];
const outputFolder = join(projectRoot, "dist");
const siteFolder = join(outputFolder, "site");
const hostFolder = join(outputFolder, "host");
const bundling = { bundle: true, minify: true, format: "esm", write: false, plugins: [squeezedShaders] };

const moduleOptions = ["--target", "wasm32-unknown-unknown", "--emit", "cdylib", "--opt", "z"];
const features = ["simd", "bulk-memory", "sign-ext", "nontrapping-float-to-int", "mutable-globals"];
const squeeze = ["--flatten", "--rereloop", "-Oz", "-Oz"];
const slimming = [
  "--strip-debug",
  "--strip-producers",
  "--low-memory-unused",
  "--traps-never-happen",
  "--one-caller-inline-max-function-size=0",
  ...squeeze,
  ...squeeze,
].concat(features.map((name) => `--enable-${name}`));

const buildModule = (entry, path) => runAside("blood", "build", entry, ...moduleOptions, "-o", path);

async function buildModules(gamePath, roomPath) {
  await buildModule("browser.root", gamePath);
  await Promise.all([
    runAside("node_modules/.bin/wasm-opt", gamePath, ...slimming, "-o", gamePath),
    buildModule("room.root", roomPath),
  ]);
  return [gamePath, roomPath].map((path) => readFileSync(path));
}

async function bundleScript(entry, options) {
  const { outputFiles } = await build({ ...bundling, entryPoints: [join(projectRoot, entry)], ...options });
  return outputFiles[0].text.trim();
}

const digest = (...contents) => {
  const hash = createHash("sha256");
  for (const content of contents) hash.update(content);
  return hash.digest("hex").slice(0, 12);
};

async function composePage(script, gameFile) {
  const styles = styleSheets.map((name) => readFileSync(join(projectRoot, "web", name), "utf8")).join("");
  const style = await transform(styles, { loader: "css", minify: true });
  const template = readFileSync(join(projectRoot, "web/index.html"), "utf8");
  return template
    .replace("%GAME_FILE%", gameFile)
    .replace("%STYLE%", () => style.code.trim())
    .replace("%SCRIPT%", () => script);
}

function weigh(page, game) {
  const [pageBytes, gameBytes] = [page, game].map((content) => gzipSync(content, { level: 9 }).length);
  const total = pageBytes + gameBytes;
  console.log(`page ${pageBytes} + game ${gameBytes} = ${total} gzipped bytes of ${DOWNLOAD_BUDGET_BYTES}`);
  if (total > DOWNLOAD_BUDGET_BYTES) throw new Error("The download budget is exceeded");
}

export async function buildEverything() {
  rmSync(outputFolder, { recursive: true, force: true });
  for (const folder of [siteFolder, hostFolder]) mkdirSync(folder, { recursive: true });
  const [game, room] = await buildModules(join(outputFolder, "manor.wasm"), join(hostFolder, "room.wasm"));
  const gameFile = `/manor-${digest(game)}.wasm`;
  const EDITION = digest(game, room);
  const [SOUND_FILE, doors] = await Promise.all([buildBand(siteFolder), buildDoor(siteFolder, room, EDITION)]);
  const names = { EDITION, GAME_FILE: gameFile, SOUND_FILE, ...doors };
  const define = Object.fromEntries(Object.entries(names).map(([name, value]) => [name, JSON.stringify(value)]));
  const page = await composePage(
    await bundleScript("web/src/main.ts", { target: "safari16", define, external: ["/band-*", "/door-*"] }),
    gameFile,
  );
  const external = ["cloudflare:workers", "./room.wasm"];
  const host = await bundleScript("host/src/worker.ts", { target: "es2024", external, define });
  writeFileSync(join(siteFolder, gameFile), game);
  writeFileSync(join(siteFolder, "index.html"), page);
  writeFileSync(join(hostFolder, "worker.js"), host);
  copyFileSync(join(projectRoot, "web/_headers"), join(siteFolder, "_headers"));
  weigh(page, game);
  await Promise.all([
    buildSounds(siteFolder),
    buildKeeper(siteFolder, page, names),
    buildSingleFile(siteFolder, game, composePage),
  ]);
}

if (import.meta.main) await buildEverything();
