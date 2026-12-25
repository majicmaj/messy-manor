import { build, transform } from "esbuild";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { projectRoot } from "./toolchain.mjs";

async function bundle(entry) {
  const path = join(projectRoot, "web/src/sounds", entry + ".ts");
  const result = await build({
    entryPoints: [path],
    bundle: true,
    format: "esm",
    minify: true,
    target: "safari16",
    write: false,
  });
  return result.outputFiles[0].text.trim();
}
const read = (name) => readFileSync(join(projectRoot, "web", name), "utf8");

export async function buildSounds(siteFolder) {
  const engine = await bundle("index");
  console.log("SoundBox", gzipSync(engine, { level: 9 }).length, "gzipped bytes");
  const script = await bundle("page");
  const style = await transform(read("base.css") + read("sounds.css"), {
    loader: "css",
    minify: true,
    target: "safari16",
  });
  const page = read("sounds.html")
    .replace("%STYLE%", () => style.code)
    .replace("%SCRIPT%", () => script);
  mkdirSync(siteFolder, { recursive: true });
  writeFileSync(join(siteFolder, "sounds.html"), page);
}
if (import.meta.main) {
  const folder = join(projectRoot, "build/sounds-page");
  await buildSounds(folder);
  const port = Number(process.env.PORT ?? 5187);
  createServer((request, response) => {
    if (request.url === "/favicon.ico") return response.writeHead(204).end();
    response.setHeader("Content-Type", "text/html; charset=utf-8");
    response.end(readFileSync(join(folder, "sounds.html")));
  }).listen(port, "127.0.0.1", () => console.log("http://127.0.0.1:" + port + "/sounds"));
}
