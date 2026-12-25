import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { openBrowser, openPage, openServer } from "./stagehand.mjs";
import { projectRoot } from "./toolchain.mjs";

const SETTLE_MILLISECONDS = 500;
const viewports = {
  desktop: { width: 1280, height: 800 },
  phone: { width: 390, height: 844 },
};

const [size = "desktop", ...names] = process.argv.slice(2);
const viewport = viewports[size];
if (!viewport || names.length === 0) throw new Error("usage: pnpm shoot desktop|phone SCENE|menu...");

const folder = join(projectRoot, "build/shots");
mkdirSync(folder, { recursive: true });
const server = await openServer(8091);
const browser = await openBrowser();
for (const name of names) {
  const address = name === "menu" ? server.address : `${server.address}/?scene=${name}`;
  const { page, problems } = await openPage(browser, address, viewport);
  await page.waitForTimeout(SETTLE_MILLISECONDS);
  const path = join(folder, `${size}-${name}.png`);
  await page.screenshot({ path });
  console.log(path, problems.join(" | "));
  await page.close();
}
await browser.close();
await server.close();
