import { build, transform } from "esbuild";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { projectRoot, run } from "./toolchain.mjs";

const DOWNLOAD_BUDGET_BYTES = 100 * 1024;
const styleSheets = ["base.css", "panels.css"];
const outputFolder = join(projectRoot, "dist");

function writeCompressed(name, content) {
  const compressed = gzipSync(content, { level: 9 });
  writeFileSync(join(outputFolder, name), content);
  writeFileSync(join(outputFolder, `${name}.gz`), compressed);
  return compressed.length;
}

async function buildPage() {
  const bundled = await build({
    entryPoints: [join(projectRoot, "web/src/main.ts")],
    bundle: true,
    minify: true,
    format: "esm",
    target: "safari16",
    write: false,
  });
  const styles = styleSheets.map((name) => readFileSync(join(projectRoot, "web", name), "utf8")).join("");
  const style = await transform(styles, { loader: "css", minify: true });
  const template = readFileSync(join(projectRoot, "web/index.html"), "utf8");
  return template
    .replace("%STYLE%", () => style.code.trim())
    .replace("%SCRIPT%", () => bundled.outputFiles[0].text.trim());
}

export async function buildClient() {
  mkdirSync(outputFolder, { recursive: true });
  const modulePath = join(outputFolder, "manor.wasm");
  run("blood", "build", "browser.root", "--target", "wasm32-unknown-unknown", "--emit", "cdylib", "-o", modulePath);
  const pageBytes = writeCompressed("index.html", await buildPage());
  const moduleBytes = writeCompressed("manor.wasm", readFileSync(modulePath));
  const total = pageBytes + moduleBytes;
  console.log(`page ${pageBytes} + game ${moduleBytes} = ${total} gzipped bytes of ${DOWNLOAD_BUDGET_BYTES}`);
  if (total > DOWNLOAD_BUDGET_BYTES) throw new Error("The download budget is exceeded");
}

export function buildServer() {
  run("blood", "build", "server.main", "-o", join(outputFolder, "server"));
}

if (import.meta.main) {
  await buildClient();
  if (!process.argv.includes("--client")) buildServer();
}
