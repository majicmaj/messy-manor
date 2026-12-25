import assert from "node:assert/strict";
import { openBrowser, openPage, openServer } from "../tools/stagehand.mjs";

const viewport = { width: 1024, height: 700 };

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
  await page.keyboard.press("KeyA", { delay: 1500 });
  await page.keyboard.press("KeyW", { delay: 1500 });
  await page.locator(".strike:disabled").waitFor({ timeout: 5000 });
  await page.close();
}

async function playTogether(browser, address) {
  const roomAddress = `${address}/?room=TEST`;
  const host = await openPage(browser, roomAddress, viewport);
  await host.page.getByText("Lady Rosewood (you)").waitFor();
  const friend = await openPage(browser, roomAddress, viewport);
  await friend.page.getByText("Major Moss (you)").waitFor();
  await friend.page.getByText("Room TEST").waitFor();
  await host.page.getByRole("button", { name: "Begin the evening" }).click();
  await friend.page.locator(".chores li").first().waitFor();
  await walkToTheBell(host.page);
  await friend.page.getByText("Lady Rosewood rang the bell.").waitFor({ timeout: 5000 });
  await friend.page.getByRole("button", { name: "Accuse nobody" }).click();
  await host.page.locator(".people li", { hasText: "Major Moss" }).getByText("voted").waitFor();
  assert.deepEqual([...host.problems, ...friend.problems], []);
}

async function walkToTheBell(page) {
  const ring = page.getByRole("button", { name: "Ring the bell" });
  await page.keyboard.down("KeyD");
  await page.waitForTimeout(700);
  await page.keyboard.up("KeyD");
  await page.keyboard.down("KeyS");
  await page.waitForTimeout(450);
  await page.keyboard.up("KeyS");
  await ring.waitFor({ timeout: 20_000 });
  await ring.click();
}

const server = await openServer(8092);
const browser = await openBrowser();
try {
  const evenings = [playAlone, walkWithFocusedButton, playTogether];
  await Promise.all(evenings.map((play) => play(browser, server.address)));
  console.log("played alone, with a focused button, and together with a friend");
} finally {
  await browser.close();
  server.close();
}
