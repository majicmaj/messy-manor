import assert from "node:assert/strict";
import { test } from "node:test";
import { cues, groups, recipe } from "../web/src/sounds/catalog.ts";

const loops = ["vacuum", "mower", "fire-alarm", "scrub", "dust", "water-pour", "kettle-pour", "fire-crackle"];

test("the review page offers every cue once with two different takes", () => {
  assert.equal(cues.length, 44);
  assert.deepEqual(
    Object.values(groups).flatMap((group) => Object.keys(group)),
    cues,
  );
  assert.deepEqual(
    cues.filter((cue) => recipe(cue)[2]),
    loops,
  );
  for (const cue of cues) {
    const [first, second] = recipe(cue);
    assert.notDeepEqual(first, second, cue);
  }
});

function checkLayer([kind, at, length, from, to, level, attack], cue) {
  assert.ok(["tone", "reed", "noise"].includes(kind), cue);
  assert.ok(at >= 0 && at + length <= 2400, cue);
  assert.ok(attack > 0 && attack < length - 2, cue);
  assert.ok(from >= 30 && from < 6000 && to >= 30 && to < 6000, cue);
  assert.ok(level > 0 && level <= 2, cue);
}

test("sound recipes fit the render window and leave room for release", () => {
  for (const cue of cues) {
    const [first, second, period] = recipe(cue);
    for (const layers of [first, second]) {
      assert.ok(layers.length > 0 && layers.length < 150, cue);
      layers.forEach((layer) => checkLayer(layer, cue));
      const duration = Math.max(...layers.map(([, at, length]) => at + length));
      assert.ok(duration >= 70, cue);
      if (period) assert.ok(period >= 500 && duration >= period && duration < period * 2, cue);
    }
  }
});
