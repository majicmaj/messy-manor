import assert from "node:assert/strict";
import { openPage } from "../tools/stagehand.mjs";
import { openSite } from "./site.mjs";

const viewport = { width: 390, height: 844 };
const PAPER_SIDE = 720;
const FILMING_MILLISECONDS = 200;

function pretendToFilm(side) {
  if (!navigator.mediaDevices) return;
  const paper = Object.assign(document.createElement("canvas"), { width: side, height: side });
  const pen = paper.getContext("2d");
  const seen = new Image();
  setInterval(() => {
    pen.fillStyle = "#777";
    pen.fillRect(0, 0, side, side);
    if (seen.src) pen.drawImage(seen, side * 0.15, side * 0.15, side * 0.7, side * 0.7);
  }, 60);
  window.film = (drawing) => {
    seen.src = `data:image/svg+xml,${encodeURIComponent(drawing)}`;
  };
  MediaDevices.prototype.getUserMedia = async () => paper.captureStream(30);
}

const drawingOn = (page) =>
  page.evaluate(() => {
    const drawing = document.querySelector(".plaque")?.cloneNode(true);
    if (!drawing) return null;
    drawing.setAttribute("style", "background:#fff");
    drawing.setAttribute("width", "600");
    drawing.setAttribute("height", "600");
    return new XMLSerializer().serializeToString(drawing);
  });

async function openPhone(browser, address) {
  const opened = await openPage(browser, "about:blank", viewport);
  await opened.page.addInitScript(pretendToFilm, PAPER_SIDE);
  await opened.page.goto(`${address}/?scene=roaming`);
  await opened.page.evaluate(() => navigator.serviceWorker.ready);
  return opened;
}

async function pointAt(guest, host, isDone) {
  while (!(await isDone())) {
    const [invitation, reply] = await Promise.all([drawingOn(host), drawingOn(guest)]);
    if (invitation) await guest.evaluate((drawing) => window.film(drawing), invitation).catch(() => null);
    if (reply) await host.evaluate((drawing) => window.film(drawing), reply);
    await host.waitForTimeout(FILMING_MILLISECONDS);
  }
}

const comeIn = (guest, host, arrived) => pointAt(guest, host, () => arrived.isVisible());
const linkOn = (host) => host.locator(".plaque").getAttribute("data-text");

async function openTheDoor(host, address) {
  await host.goto(address);
  await host.getByRole("button", { name: "Nearby" }).click();
  await host.getByRole("button", { name: "Host" }).click();
  await host.getByRole("button", { name: "Invite nearby" }).click();
  await host.locator(".plaque").waitFor();
}

async function joinByScanning(guest, host, address) {
  await guest.goto(address);
  await guest.getByRole("button", { name: "Nearby" }).click();
  await guest.locator(".menu", { hasText: "Nearby" }).getByRole("button", { name: "Join" }).click();
  await comeIn(guest, host, guest.locator(".tile.you[aria-label='Guest 2']"));
}

async function joinByLink(guest, host) {
  await guest.goto(await linkOn(host));
  await comeIn(guest, host, guest.locator(".tile.you[aria-label='Guest 3']"));
}

async function slipOutAndBackIn(guest, host) {
  const chores = await guest.locator(".pips").innerHTML();
  await guest.goto("about:blank");
  await host.getByRole("button", { name: "Bring them back" }).click();
  await host.locator(".plaque").waitFor();
  await guest.goto(await linkOn(host));
  await comeIn(guest, host, guest.locator(".pips"));
  assert.equal(await guest.locator(".pips").innerHTML(), chores);
  await host.getByRole("button", { name: "Close" }).click();
  await host.getByRole("button", { name: "Bring them back" }).waitFor({ state: "hidden" });
}

export async function playNearby(browser) {
  const { address, vanish } = await openSite();
  const phones = await Promise.all([1, 2, 3].map(() => openPhone(browser, address)));
  await vanish();
  const [host, scanner, linker] = phones.map(({ page }) => page);
  await openTheDoor(host, address);
  await joinByScanning(scanner, host, address);
  await joinByLink(linker, host);
  await host.getByRole("button", { name: "Close" }).click();
  await host.getByRole("button", { name: "Begin the evening" }).click();
  await Promise.all([scanner, linker].map((page) => page.locator(".pips").waitFor()));
  await slipOutAndBackIn(scanner, host);
  const problems = phones.flatMap((phone) => phone.problems);
  assert.deepEqual(
    problems.filter((problem) => !problem.includes("ERR_CONNECTION_REFUSED")),
    [],
  );
  await Promise.all(phones.map(({ page }) => page.context().close()));
}
