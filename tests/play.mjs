import assert from "node:assert/strict";
import { openBrowser, openPage, openServer } from "../tools/stagehand.mjs";

const viewport = { width: 700, height: 500 };
const PORT = 8092;
const KEEPSAKE_MILLISECONDS = 2200;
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

async function arriveDuringADeploy(browser, address) {
  const context = await browser.newContext({ viewport });
  const page = await context.newPage();
  let visits = 0;
  page.on("request", (request) => (visits += request.isNavigationRequest() ? 1 : 0));
  await page.route("**/*.wasm", (route) =>
    visits > 1 ? route.continue() : route.fulfill({ contentType: "text/html", body: "stale" }),
  );
  await page.goto(address);
  await page.waitForEvent("load");
  await page.getByRole("button", { name: "Play with bots" }).click();
  await page.getByRole("button", { name: "Begin the evening" }).waitFor();
  assert.equal(visits, 2);
  await context.close();
}

async function openPhone(browser, address) {
  const opened = await openPage(browser, address, viewport, { permissions: ["clipboard-read", "clipboard-write"] });
  return { ...opened, context: opened.page.context() };
}

async function shareTheLink(page) {
  await page.getByRole("button", { name: "Host a game with friends" }).click();
  await page.getByRole("button", { name: "Copy link" }).click();
  await page.getByRole("button", { name: "Copied" }).waitFor();
  return page.evaluate(() => navigator.clipboard.readText());
}

async function playTogether(browser, address) {
  const host = await openPhone(browser, address);
  const link = await shareTheLink(host.page);
  assert.match(link, /\/[A-Z]{4}$/);
  const friend = await openPhone(browser, link);
  await friend.page.getByText("Major Moss (you)").waitFor();
  await host.page.locator(".people li", { hasText: "Major Moss" }).getByText("here").waitFor();
  await host.page.getByRole("button", { name: "Larger party" }).click();
  await friend.page.getByText("9 people").waitFor();
  await host.page.getByRole("button", { name: "Begin the evening" }).click();
  await friend.page.locator(".chores li").first().waitFor();
  await dropTheLine(friend);
  await comeBack(friend, address, link);
  await playInAnotherTab(friend, link);
  assert.deepEqual([...host.problems, ...friend.problems], []);
}

async function dropTheLine({ page }) {
  await page.evaluate(() => window.roomSockets.forEach((socket) => socket.close()));
  await page.getByText("Reconnecting").waitFor();
  await page.getByText("Reconnecting").waitFor({ state: "detached" });
}

async function comeBack({ page }, address, link) {
  const chores = await page.locator(".chores").textContent();
  for (const doorway of [address, link]) {
    await page.goto(doorway);
    await page.locator(".chores li").first().waitFor();
    assert.equal(await page.locator(".chores").textContent(), chores);
    assert.equal(page.url(), link);
  }
}

async function playInAnotherTab({ page, context }, link) {
  const other = await context.newPage();
  await other.goto(link);
  await other.locator(".chores li").first().waitFor();
  await page.getByText("You are playing elsewhere").waitFor();
  await other.getByRole("button", { name: "Leave the manor" }).click();
  await other.getByRole("button", { name: "Host a game with friends" }).waitFor();
}

async function surviveARestart(browser, server) {
  const { page } = await openPhone(browser, `${server.address}/STAY`);
  await page.getByRole("button", { name: "Begin the evening" }).click();
  await page.locator(".chores li").first().waitFor();
  const chores = await page.locator(".chores").textContent();
  await page.waitForTimeout(KEEPSAKE_MILLISECONDS);
  await server.close();
  await page.getByText("Reconnecting").waitFor();
  const reopened = await openServer(PORT, { keepsRooms: true });
  await page.getByText("Reconnecting").waitFor({ state: "detached" });
  assert.equal(await page.locator(".chores").textContent(), chores);
  return reopened;
}

let server = await openServer(PORT);
const browser = await openBrowser();
try {
  const evenings = [playAlone, walkWithFocusedButton, mendTheFuse, arriveDuringADeploy, playTogether];
  await Promise.all(evenings.map((play) => play(browser, server.address)));
  server = await surviveARestart(browser, server);
  console.log("played alone, mended the fuse, shared a link, dropped out, came back and survived a restart");
} finally {
  await browser.close();
  await server.close();
}
