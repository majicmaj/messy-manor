import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { openBrowser, openPage, openServer } from "./stagehand.mjs";
import { projectRoot } from "./toolchain.mjs";

const COLUMNS = 8;
const FRAMES = 24;
const CURTAIN_MILLISECONDS = 150;
const STEP_MILLISECONDS = 200;
const REHEARSAL_MILLISECONDS = 700;
const viewports = { phone: { width: 390, height: 844 }, desktop: { width: 960, height: 600 } };

const [size = "phone", ...takes] = process.argv.slice(2);
const viewport = viewports[size];
if (!viewport || takes.length === 0) throw new Error("usage: pnpm film phone|desktop SCENE[@LUCK]|begin[@LUCK]...");

async function openSet(browser, address, scene, luck) {
  const { page, problems } = await openPage(browser, "about:blank", viewport);
  await page.addInitScript(`Math.random = () => ${Number(luck)}`);
  await page.clock.install({ time: 0 });
  await page.goto(scene === "begin" ? address : `${address}/?scene=${scene}`);
  await page.waitForTimeout(REHEARSAL_MILLISECONDS);
  if (scene === "begin") {
    await page.getByRole("button", { name: "Solo" }).click();
    await page.waitForTimeout(REHEARSAL_MILLISECONDS);
  }
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + CURTAIN_MILLISECONDS);
  if (scene === "begin") {
    await page.getByRole("button", { name: "Begin the evening" }).click();
  }
  return { page, problems };
}

async function film(page, folder) {
  for (let frame = 0; frame < FRAMES; frame += 1) {
    await page.clock.runFor(STEP_MILLISECONDS);
    await page.screenshot({ path: join(folder, `${String(frame).padStart(3, "0")}.png`) });
  }
}

function develop(folder, strip) {
  const layout = `scale=iw/2:-1,tile=${COLUMNS}x${Math.ceil(FRAMES / COLUMNS)}:padding=6`;
  const input = ["-v", "error", "-y", "-i", join(folder, "%03d.png")];
  execFileSync("ffmpeg", [...input, "-vf", layout, "-frames:v", "1", strip]);
}

async function shoot(browser, address, take) {
  const [scene, luck = "0"] = take.split("@");
  const folder = join(projectRoot, "build/film", take);
  rmSync(folder, { recursive: true, force: true });
  mkdirSync(folder, { recursive: true });
  const { page, problems } = await openSet(browser, address, scene, luck);
  await film(page, folder);
  await page.close();
  const strip = join(projectRoot, `build/film/${size}-${take}.png`);
  develop(folder, strip);
  console.log(strip, problems.join(" | "));
}

const server = await openServer(8093);
const browser = await openBrowser();
await Promise.all(takes.map((take) => shoot(browser, server.address, take)));
await browser.close();
await server.close();
