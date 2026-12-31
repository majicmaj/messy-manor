import assert from "node:assert/strict";
import { readdirSync, statSync } from "node:fs";
import { test } from "node:test";
import { loudness } from "../tools/foley/loudness.mjs";
import { scores } from "../tools/foley/scores.mjs";
import { cues, loopSeconds } from "../web/src/sounds/catalog.ts";

const recordings = new URL("../web/foley/", import.meta.url);
const largestRecording = 70_000;

test("every cue has two different recipes and nothing is left over", () => {
  assert.equal(cues.length, 55);
  assert.deepEqual(Object.keys(scores).toSorted(), [...cues].toSorted());
  for (const [cue, takes] of Object.entries(scores)) {
    assert.equal(takes.length, 2, cue);
    assert.notDeepEqual(takes[0], takes[1], cue);
  }
});

test("the player and the recipes agree on how long each loop is", () => {
  for (const cue of cues) {
    for (const take of scores[cue]) assert.equal(take.loop, loopSeconds[cue], cue);
  }
});

test("every take is recorded and small enough to fetch on a phone", () => {
  const expected = cues.flatMap((cue) => [cue + "-a.mp3", cue + "-b.mp3"]);
  assert.deepEqual(readdirSync(recordings).toSorted(), expected.toSorted());
  for (const name of expected) {
    const { size } = statSync(new URL(name, recordings));
    assert.ok(size > 1000 && size < largestRecording, name);
  }
});

test("the more often a sound plays, the quieter it is", () => {
  assert.deepEqual(Object.keys(loudness).toSorted(), [...cues].toSorted());
  const loops = cues.filter((cue) => loopSeconds[cue]);
  const treads = cues.filter((cue) => cue.startsWith("step-"));
  for (const cue of [...loops, ...treads]) assert.ok(loudness[cue] <= loudness["pick-up"] * 0.7, cue);
  for (const cue of cues) assert.ok(loudness[cue] <= loudness.strike, cue);
});
