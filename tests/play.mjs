import assert from "node:assert/strict";
import { openBrowser, openPage, openServer } from "../tools/stagehand.mjs";

const viewport = { width: 700, height: 500 };
const MENDING_MILLISECONDS = 1600;
const SWITCH_COLUMNS = [-88, 0, 88];
const SWITCH_ROWS = [-46, 58];

async function playAlone(browser, address) {
  const { page, problems } = await openPage(browser, address, viewport);
  await page.getByRole("button", { name: "Play with bots" }).click();
  await page.getByRole("button", { name: "Begin the evening" }).click();
  await page.locator(".chores li").first().waitFor();
  assert.deepEqual(problems, []);
  await page.close();
}

async function walkWithFocusedButton(browser, address) {
  const { page } = await openPage(browser, `${address}/?scene=murderer`, viewport);
  const strike = page.getByRole("button", { name: "Strike" });
  await strike.focus();
  await page.keyboard.press("KeyD", { delay: 1500 });
  await page.keyboard.press("KeyW", { delay: 1500 });
  await page.locator(".strike:disabled").waitFor({ timeout: 5000 });
  await page.close();
}

async function mendTheFuse(browser, address) {
  const { page, problems } = await openPage(browser, `${address}/?scene=fuse`, viewport);
  const alert = page.getByText("The lights are out.", { exact: false });
  await alert.waitFor();
  await page.waitForTimeout(MENDING_MILLISECONDS);
  for (const across of SWITCH_COLUMNS) {
    for (const down of SWITCH_ROWS) await page.mouse.click(viewport.width / 2 + across, viewport.height / 2 + down);
  }
  await alert.waitFor({ state: "detached", timeout: 5000 });
  assert.deepEqual(problems, []);
  await page.close();
}

async function playTogether(browser, address) {
  const roomAddress = `${address}/?room=TEST`;
  const host = await openPage(browser, roomAddress, viewport);
  await host.page.getByText("Lady Rosewood (you)").waitFor();
  const friend = await openPage(browser, roomAddress, viewport);
  await friend.page.getByText("Major Moss (you)").waitFor();
  await friend.page.getByText("Room TEST").waitFor();
  await host.page.getByRole("button", { name: "Larger party" }).click();
  await friend.page.getByText("9 people").waitFor();
  await host.page.getByRole("button", { name: "Begin the evening" }).click();
  await friend.page.locator(".chores li").first().waitFor();
  assert.deepEqual([...host.problems, ...friend.problems], []);
}

const server = await openServer(8092);
const browser = await openBrowser();
try {
  const evenings = [playAlone, walkWithFocusedButton, mendTheFuse, playTogether];
  await Promise.all(evenings.map((play) => play(browser, server.address)));
  console.log("played alone, mended the fuse by hand, and played with a friend");
} finally {
  await browser.close();
  server.close();
}
