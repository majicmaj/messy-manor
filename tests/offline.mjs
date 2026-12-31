import assert from "node:assert/strict";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { openPage } from "../tools/stagehand.mjs";
import { projectRoot } from "../tools/toolchain.mjs";

const viewport = { width: 700, height: 500 };
const singleFile = pathToFileURL(join(projectRoot, "dist/site/messy-manor.html")).href;

async function playSolo(page) {
  await page.getByRole("button", { name: "Solo" }).click();
  await page.getByRole("button", { name: "Begin the evening" }).click();
  await page.locator(".pips").waitFor();
  await page.getByRole("button", { name: "Sound off" }).waitFor();
}

export async function playWithoutALine(browser, address) {
  const { page, problems } = await openPage(browser, `${address}/?scene=roaming`, viewport);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.context().setOffline(true);
  await page.goto(address);
  assert.ok(await page.getByRole("button", { name: "Host" }).isDisabled());
  await playSolo(page);
  const isRecorded = await page.evaluate(async () => {
    const [larder] = await caches.keys();
    const kept = await (await caches.open(larder)).keys();
    const recording = kept.find(({ url }) => url.endsWith("bonk-a.mp3"));
    return (await fetch(recording.url)).ok;
  });
  assert.ok(isRecorded);
  assert.deepEqual(problems, []);
  await page.context().close();
}

export async function playFromDisk(browser) {
  const { page, problems } = await openPage(browser, "about:blank", viewport, { offline: true });
  const requests = [];
  page.on("request", (request) => /^(https?|ws)/.test(request.url()) && requests.push(request.url()));
  await page.goto(singleFile);
  await page.getByRole("button", { name: "Solo" }).waitFor();
  assert.equal(await page.getByRole("button", { name: "Host" }).count(), 0);
  await playSolo(page);
  assert.deepEqual([...problems, ...requests], []);
  await page.context().close();
}
