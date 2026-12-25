import assert from "node:assert/strict";
import { test } from "node:test";
import { measureBlood } from "../tools/quality/blood-measure.mjs";
import { inspect } from "../tools/quality/rules.mjs";
import { measureScript } from "../tools/quality/script-measure.mjs";

function measureOne(measurement) {
  const { cyclomatic, cognitive, nesting } = measurement.functions[0];
  return { cyclomatic, cognitive, nesting };
}

test("nested blood branches cost more than flat ones", () => {
  const nested = "fn seek(x: u32) -> u32 { for item in x { if item > 1 && item < 9 { return 1 } } 0 }";
  const flat = "fn seek(x: u32) -> u32 { if x == 1 { return 1 } if x == 2 { return 2 } 0 }";
  assert.deepEqual(measureOne(measureBlood(nested)), { cyclomatic: 4, cognitive: 4, nesting: 2 });
  assert.deepEqual(measureOne(measureBlood(flat)), { cyclomatic: 3, cognitive: 2, nesting: 1 });
});

test("a blood match counts its arms once each", () => {
  const source = "fn pick(x: u32) -> u32 needs { Net } { match x { 1 => 5, 2 => { 6 }, _ => 7 } }";
  assert.deepEqual(measureOne(measureBlood(source)), { cyclomatic: 3, cognitive: 1, nesting: 1 });
});

test("else if chains stay flat in both languages", () => {
  const blood = "fn pick(x: u32) -> u32 { if x == 1 { 1 } else if x == 2 { 2 } else { 3 } }";
  const script = "function pick(x) { if (x === 1) { return 1; } else if (x === 2) { return 2; } else { return 3; } }";
  const expected = { cyclomatic: 3, cognitive: 3, nesting: 1 };
  assert.deepEqual(measureOne(measureBlood(blood)), expected);
  assert.deepEqual(measureOne(measureScript("pick.ts", script)), expected);
});

test("text that looks like code is ignored", () => {
  const source = 'fn say() -> str { "// if ${name("}")} { while" }';
  const { comments, functions } = measureBlood(source);
  assert.deepEqual(comments, []);
  assert.equal(functions[0].cognitive, 0);
});

test("comments, vague names and long files are reported", () => {
  const vague = "fn add(q: u32) {\n    let z = q\n}\n// why";
  assert.deepEqual(inspect("add.blood", vague), [
    "add.blood:4 comment: let names and structure explain the code",
    'add.blood:1 add: unclear name "q"',
    'add.blood:1 add: unclear name "z"',
  ]);
  assert.match(inspect("long.ts", "let one;\n".repeat(201))[0], /201 lines long/);
  assert.match(inspect("quiet.ts", "/* oxlint-disable */")[0], /comment/);
});
