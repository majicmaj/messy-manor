import { openPage } from "../tools/stagehand.mjs";

const viewport = { width: 390, height: 500 };
const MOST_PEOPLE = 12;

export async function fillTheHouse(browser, address) {
  const link = `${address}/FULL`;
  const enter = () => openPage(browser, link, viewport);
  const host = await enter();
  await dismissTheBots(host.page);
  await host.page.evaluate(openLines, MOST_PEOPLE - 1);
  await host.page
    .locator(".tile.present")
    .nth(MOST_PEOPLE - 2)
    .waitFor();
  await host.page.getByRole("button", { name: "Begin the evening" }).click();
  await host.page.locator(".pips").waitFor();
  const latecomer = await enter();
  await latecomer.page.getByText("Next game!").waitFor();
  await Promise.all([host, latecomer].map(({ page }) => page.close()));
}

function openLines(friends) {
  const [line] = window.roomSockets;
  window.friends = Array.from({ length: friends }, (_, index) => {
    return new WebSocket(line.url.replace(/guest=\d+/, `guest=${index + 1}`));
  });
}

async function dismissTheBots(page) {
  for (const bots of [2, 1, 0]) {
    await page.getByRole("button", { name: "Fewer bots" }).click();
    await page.locator(".bots", { hasText: String(bots) }).waitFor();
  }
}
