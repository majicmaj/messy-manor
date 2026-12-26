import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { Deed } from "../web/src/deeds.ts";
import { Manor } from "../web/src/manor.ts";
import { projectRoot } from "../tools/toolchain.mjs";

const MEMORY_BUDGET_BYTES = 16 * 1024 * 1024;
const EVENING_TICKS = 9000;
const idle = { pushX: 0, pushY: 0, deed: Deed.Idle, choice: 0 };
const scenes = [
  "lobby",
  "friends",
  "short-handed",
  "shut-in",
  "dusk",
  "roaming",
  "SortingTable",
  "fire",
  "hiding",
  "murderer",
  "corpse",
  "ambush",
  "blackout",
  "meeting",
  "verdict",
  "murderers-win",
];

function openManor() {
  const moduleBytes = readFileSync(join(projectRoot, "dist/manor.wasm"));
  return Manor.load(new Response(moduleBytes, { headers: { "content-type": "application/wasm" } }));
}

function declaredHudFields() {
  const source = readFileSync(join(projectRoot, "web/src/hud-model.ts"), "utf8");
  const body = source.split("export interface Hud {")[1].split("}")[0];
  return [...body.matchAll(/^\s+(\w+):/gm)].map(([, name]) => name).toSorted();
}

test("every scene produces the hud that the page declares", async () => {
  const manor = await openManor();
  for (const scene of scenes) {
    assert.ok(manor.stage(scene), scene);
    assert.deepEqual(Object.keys(manor.freshHud()).toSorted(), declaredHudFields(), scene);
    assert.equal(manor.freshHud(), null);
  }
});

test("unknown scenes are refused", async () => {
  const manor = await openManor();
  assert.equal(manor.stage("ballroom"), false);
});

test("deeds sent from the page reach the rules", async () => {
  const manor = await openManor();
  manor.stage("murderer");
  manor.order({ ...idle, deed: Deed.Strike });
  assert.ok(manor.freshHud().strike_seconds > 0);
  manor.stage("corpse");
  manor.order({ ...idle, deed: Deed.Report });
  assert.equal(manor.freshHud().screen, "meeting");
  manor.order({ ...idle, deed: Deed.Accuse, choice: 5 });
  assert.equal(manor.freshHud().people[5].votes, 1);
  manor.stage("roaming");
  manor.freshHud();
  manor.hear(new Uint8Array([1, 2, 3]));
  assert.equal(manor.freshHud(), null);
});

test("a whole evening stays inside the memory budget", async () => {
  const manor = await openManor();
  manor.host(7);
  manor.order({ ...idle, deed: Deed.Begin });
  for (let tick = 0; tick < EVENING_TICKS; tick += 1) {
    manor.order(idle);
    manor.paint(1 / 30, 1, 1.6);
    manor.freshHud();
  }
  const memoryBytes = manor.memoryBytes;
  console.log(`memory after ${EVENING_TICKS} ticks: ${memoryBytes} bytes`);
  assert.ok(memoryBytes < MEMORY_BUDGET_BYTES);
});
