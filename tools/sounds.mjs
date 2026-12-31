import { build, transform } from "esbuild";
import { createHash } from "node:crypto";
import { cpSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { projectRoot } from "./toolchain.mjs";

const recordings = join(projectRoot, "web/foley");

export function foleyFolder() {
  const hash = createHash("sha256");
  for (const name of readdirSync(recordings).toSorted()) hash.update(readFileSync(join(recordings, name)));
  return "foley-" + hash.digest("hex").slice(0, 12);
}

export const minifiedStyles = {
  name: "minified-styles",
  setup(bundler) {
    bundler.onLoad({ filter: /\.css$/ }, async ({ path }) => {
      const { code } = await transform(readFileSync(path, "utf8"), { loader: "css", minify: true, target: "safari16" });
      return { contents: code, loader: "text" };
    });
  },
};

async function bundle(entry, folder) {
  const path = join(projectRoot, "web/src/sounds", entry + ".ts");
  const result = await build({
    entryPoints: [path],
    bundle: true,
    format: "esm",
    minify: true,
    target: "safari16",
    define: { FOLEY_FOLDER: JSON.stringify(folder), TAPES: "{}" },
    write: false,
    plugins: [minifiedStyles],
  });
  return result.outputFiles[0].text.trim();
}

export const playedTakes = () => readdirSync(recordings).filter((name) => name.endsWith("-a.mp3"));

export const tapes = () =>
  Object.fromEntries(
    playedTakes().map((name) => [
      name,
      `data:audio/mpeg;base64,${readFileSync(join(recordings, name)).toString("base64")}`,
    ]),
  );

const read = (name) => readFileSync(join(projectRoot, "web", name), "utf8");

export async function buildBand(siteFolder) {
  const band = await bundle("band", foleyFolder());
  const name = "/band-" + createHash("sha256").update(band).digest("hex").slice(0, 12) + ".js";
  writeFileSync(join(siteFolder, name), band);
  console.log("band", gzipSync(band, { level: 9 }).length, "gzipped bytes, fetched after the game opens");
  return name;
}

export async function buildSounds(siteFolder) {
  const folder = foleyFolder();
  const script = await bundle("page", folder);
  const style = await transform(read("base.css") + read("sounds.css"), {
    loader: "css",
    minify: true,
    target: "safari16",
  });
  const page = read("sounds.html")
    .replace("%STYLE%", () => style.code)
    .replace("%SCRIPT%", () => script);
  mkdirSync(siteFolder, { recursive: true });
  cpSync(recordings, join(siteFolder, folder), { recursive: true });
  writeFileSync(join(siteFolder, "sounds.html"), page);
}
if (import.meta.main) {
  const folder = join(projectRoot, "build/sounds-page");
  await buildSounds(folder);
  const port = Number(process.env.PORT ?? 5187);
  createServer((request, response) => {
    const isRecording = /^\/foley-[0-9a-f]+\/[a-z-]+\.mp3$/.test(request.url);
    response.setHeader("Content-Type", isRecording ? "audio/mpeg" : "text/html; charset=utf-8");
    response.end(readFileSync(join(folder, isRecording ? request.url : "sounds.html")));
  }).listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port + "/sounds"));
}
