import assert from "node:assert/strict";
import { loseYourLife, readTheVerdict, winAndPlayAgain } from "./drama.mjs";
import { fillTheHouse, outlastAnOldRoom } from "./crowd.mjs";
import { hearTheHouse } from "./listening.mjs";
import { playNearby } from "./nearby.mjs";
import { playFromDisk, playWithoutALine } from "./offline.mjs";
import { openBrowser, openPage, openServer } from "../tools/stagehand.mjs";

const viewport = { width: 700, height: 500 };
const PORT = 8092;
const KEEPSAKE_MILLISECONDS = 2200;
const MENDING_MILLISECONDS = 1600;
const SWITCH_COLUMNS = [-88, 0, 88];
const SWITCH_ROWS = [-46, 58];

async function playAlone(browser, address) {
  const { page, problems } = await openPage(browser, address, viewport);
  await page.getByLabel("Name").fill("mAjD");
  await page.getByRole("button", { name: "Solo" }).click();
  await page.getByRole("button", { name: "Begin the evening" }).click();
  await page.locator(".pips").waitFor();
  await page.locator(".duck").first().waitFor();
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

async function openADoor(browser, address) {
  const { page, problems } = await openPage(browser, `${address}/?scene=shut-in`, viewport);
  const door = page.locator("button[aria-label=Door]");
  await page.keyboard.press("KeyW", { delay: 1000 });
  for (let step = 0; step < 20 && !(await door.isVisible()); step += 1) {
    await page.keyboard.press("KeyA", { delay: 100 });
  }
  await page.keyboard.press("KeyE");
  await door.waitFor({ state: "hidden" });
  await door.waitFor();
  assert.deepEqual(problems, []);
  await page.close();
}

async function mendTheFuse(browser, address) {
  const { page, problems } = await openPage(browser, `${address}/?scene=fuse`, viewport);
  const alert = page.locator(".peril");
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
  await page.getByRole("button", { name: "Solo" }).click();
  await page.getByRole("button", { name: "Begin the evening" }).waitFor();
  assert.equal(visits, 2);
  await context.close();
}

async function openPhone(browser, address) {
  const opened = await openPage(browser, address, viewport, { permissions: ["clipboard-read", "clipboard-write"] });
  return { ...opened, context: opened.page.context() };
}

async function shareTheLink(page) {
  await page.getByRole("button", { name: "Host" }).click();
  await page.getByRole("button", { name: "Copy link" }).click();
  await page.locator("[data-outcome=sent]").waitFor();
  return page.evaluate(() => navigator.clipboard.readText());
}

async function playTogether(browser, address) {
  const host = await openPhone(browser, address);
  const link = await shareTheLink(host.page);
  assert.match(link, /\/[A-Z]{4}$/);
  const friend = await openPhone(browser, link);
  await friend.page.locator(".tile.you[aria-label='Guest 2']").waitFor();
  await host.page.locator(".tile:not(.away)[aria-label='Guest 2']").waitFor();
  await sayYourName(friend.page, host.page);
  await changeTheBots(host.page, friend.page);
  await host.page.getByRole("button", { name: "Begin the evening" }).click();
  await friend.page.locator(".pips").waitFor();
  await dropTheLine(friend);
  await comeBack(friend, address, link);
  await playInAnotherTab(friend, link);
  assert.deepEqual([...host.problems, ...friend.problems], []);
}

async function sayYourName(friendPage, hostPage) {
  await friendPage.locator(".tile.you").click();
  await friendPage.getByLabel("Name").fill("Theo");
  await friendPage.getByRole("button", { name: "OK" }).click();
  await hostPage.getByText("Theo").waitFor();
}

async function changeTheBots(hostPage, friendPage) {
  assert.equal(await friendPage.locator(".tile.bot").count(), 3);
  for (let bots = 2; bots >= 0; bots -= 1) {
    await hostPage.getByRole("button", { name: "Fewer bots" }).click();
    await friendPage.locator(".bots", { hasText: String(bots) }).waitFor();
  }
  assert.equal(await friendPage.locator(".tile.nobody").count(), 2);
  assert.ok(await hostPage.getByRole("button", { name: "Begin the evening" }).isDisabled());
  await friendPage.locator(".awaited").waitFor();
  await friendPage.getByRole("button", { name: "More bots" }).click();
  await hostPage.locator(".tile.bot").first().waitFor();
  await hostPage.getByRole("button", { name: "More bots" }).click();
  await friendPage.locator(".tile.bot").nth(1).waitFor();
}

async function dropTheLine({ page }) {
  await page.evaluate(() => window.roomSockets.forEach((socket) => socket.close()));
  await page.locator(".spinner").waitFor();
  await page.locator(".spinner").waitFor({ state: "detached" });
}

async function comeBack({ page }, address, link) {
  const chores = await page.locator(".pips").innerHTML();
  for (const doorway of [address, link]) {
    await page.goto(doorway);
    await page.locator(".pips").waitFor();
    assert.equal(await page.locator(".pips").innerHTML(), chores);
    assert.equal(page.url(), link);
  }
}

async function playInAnotherTab({ page, context }, link) {
  const other = await context.newPage();
  await other.goto(link);
  await other.locator(".pips").waitFor();
  await page.getByText("Open elsewhere").waitFor();
  await other.getByRole("button", { name: "Leave the manor" }).click();
  await other.getByRole("button", { name: "Host" }).waitFor();
}

async function surviveARestart(browser, server) {
  const { page } = await openPhone(browser, `${server.address}/STAY`);
  await page.getByRole("button", { name: "Begin the evening" }).click();
  await page.locator(".pips").waitFor();
  const chores = await page.locator(".pips").innerHTML();
  await page.waitForTimeout(KEEPSAKE_MILLISECONDS);
  await server.close();
  await page.locator(".spinner").waitFor();
  const reopened = await openServer(PORT, { keepsRooms: true });
  await page.locator(".spinner").waitFor({ state: "detached" });
  assert.equal(await page.locator(".pips").innerHTML(), chores);
  return reopened;
}

let server = await openServer(PORT);
const browser = await openBrowser();
try {
  const evenings = [
    playAlone,
    walkWithFocusedButton,
    openADoor,
    loseYourLife,
    readTheVerdict,
    winAndPlayAgain,
    mendTheFuse,
    hearTheHouse,
    arriveDuringADeploy,
    playTogether,
    fillTheHouse,
    outlastAnOldRoom,
    playWithoutALine,
    playNearby,
  ];
  await Promise.all(evenings.map((play) => play(browser, server.address)));
  [server] = await Promise.all([surviveARestart(browser, server), playFromDisk(browser)]);
  console.log("played alone, mended the fuse, shared a link, dropped out, came back and survived a restart");
} finally {
  await browser.close();
  await server.close();
}
