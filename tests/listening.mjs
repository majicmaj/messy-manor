import assert from "node:assert/strict";
import { openPage } from "../tools/stagehand.mjs";

const viewport = { width: 700, height: 500 };

function recordCues() {
  window.heardCues = [];
  const { fetch } = window;
  window.fetch = async (...request) => {
    const response = await fetch(...request);
    const cue = /foley-\w+\/([\w-]+)-a\.mp3/.exec(String(request[0]))?.[1];
    if (!cue) return response;
    const bytes = await response.arrayBuffer();
    bytes.cue = cue;
    return { ok: response.ok, arrayBuffer: () => bytes };
  };
  const { decodeAudioData } = BaseAudioContext.prototype;
  BaseAudioContext.prototype.decodeAudioData = async function (bytes) {
    const { cue } = bytes;
    return Object.assign(await decodeAudioData.call(this, bytes), { cue });
  };
  const { start } = AudioBufferSourceNode.prototype;
  AudioBufferSourceNode.prototype.start = function (...when) {
    window.heardCues.push(this.buffer.cue);
    return start.apply(this, when);
  };
}

async function sitInOn(browser, address, scene) {
  const opened = await openPage(browser, "about:blank", viewport);
  await opened.page.addInitScript(recordCues);
  await opened.page.goto(`${address}/?scene=${scene}`);
  await opened.page.getByRole("button", { name: "Sound off" }).waitFor();
  await opened.page.mouse.click(2, viewport.height / 2);
  return opened;
}

const waitToHear = (page, cue) =>
  page.waitForFunction((name) => window.heardCues.includes(name), cue, { timeout: 8000 });

export async function hearTheHouse(browser, address) {
  const { page, problems } = await sitInOn(browser, address, "murderer");
  await page.keyboard.press("KeyQ");
  await waitToHear(page, "strike");
  await page.keyboard.press("KeyF");
  await waitToHear(page, "lights-out");
  await page.keyboard.press("KeyA", { delay: 1500 });
  assert.ok((await page.evaluate(() => window.heardCues)).some((cue) => cue.startsWith("step-")));
  await page.getByRole("button", { name: "Sound off" }).click();
  const count = await page.evaluate(() => window.heardCues.length);
  await page.keyboard.press("KeyD", { delay: 1000 });
  assert.equal(await page.evaluate(() => window.heardCues.length), count);
  assert.deepEqual(problems, []);
  await page.close();
}
