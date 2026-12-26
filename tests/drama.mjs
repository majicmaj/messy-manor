import assert from "node:assert/strict";
import { openPage } from "../tools/stagehand.mjs";

const viewport = { width: 700, height: 500 };

export async function loseYourLife(browser, address) {
  const { page, problems } = await openPage(browser, `${address}/?scene=ambush`, viewport);
  await page.locator(".murder .killer").waitFor({ timeout: 15_000 });
  await Promise.all([page.getByText("Ghost").waitFor(), page.locator(".murder").waitFor({ state: "hidden" })]);
  assert.deepEqual(problems, []);
  await page.close();
}

export async function readTheVerdict(browser, address) {
  const { page, problems } = await openPage(browser, `${address}/?scene=verdict`, viewport);
  await page.locator(".leader .voter").nth(5).waitFor();
  await page.locator(".tally").waitFor({ state: "hidden" });
  await page.getByText("Guilty!").waitFor();
  assert.deepEqual(problems, []);
  await page.close();
}

export async function winAndPlayAgain(browser, address) {
  const { page, problems } = await openPage(browser, `${address}/?scene=household-wins`, viewport);
  await page.locator(".won").waitFor();
  await page.locator(".won").waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Begin the evening" }).click();
  await page.locator(".pips").waitFor();
  assert.deepEqual(problems, []);
  await page.close();
}
