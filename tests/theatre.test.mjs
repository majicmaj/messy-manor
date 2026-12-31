import assert from "node:assert/strict";
import { test } from "node:test";
import { scenesBetween } from "../web/src/theatre/programme.ts";
import { encircle } from "../web/src/theatre/rings.ts";
import { Mood, Role, Stage } from "../web/src/theatre/stage.ts";

const MOST_STROKES = 6000;
const BROADEST_VIEW = 2.2;
const NARROWEST_VIEW = 0.45;
const people = Array.from({ length: 12 }, (_, seat) => ({ seat, dead: seat === 3, murderer: seat > 9 }));
const calmHud = {
  screen: "roaming",
  headline: "",
  news: [],
  seat: 0,
  alive: true,
  killer: null,
  murderer: false,
  people,
};
const moment = (changes = {}) => ({ ...calmHud, ...changes });
const cuesOf = (scenes) => scenes.map(({ cues }) => cues.map(([, cue]) => cue).at(-1));
const shows = (before, now, expected) => assert.deepEqual(cuesOf(scenesBetween(before, now, 0)), expected);
const dead = { alive: false, killer: 10 };
const lost = { screen: "over", headline: "murderers" };
const puppets = { act: () => new Float32Array(24).fill(0.5) };

function perform(scene, aspect) {
  const stage = new Stage(puppets);
  for (let time = 0; time <= scene.seconds; time += 0.05) {
    stage.open(time, aspect);
    scene.draw(stage);
    stage.frame();
    const { floats, eyeX, eyeY, halfHeight } = stage.close();
    assert.ok(floats.every(Number.isFinite), `a broken stroke at ${time}`);
    assert.ok([eyeX, eyeY, halfHeight].every(Number.isFinite), `a broken view at ${time}`);
    assert.ok(floats.length / 12 < MOST_STROKES, `${floats.length / 12} strokes at ${time}`);
  }
}

test("an ordinary moment has no scene", () => {
  shows(moment(), moment(), []);
  shows(moment({ screen: "meeting" }), moment(), []);
});

test("the guests arrive only when an evening begins", () => {
  shows(moment({ screen: "lobby" }), moment(), ["round-start"]);
  shows(moment(lost), moment(), ["round-start"]);
  shows(null, moment(), []);
});

test("the victim sees the murder, and a banished guest does not", () => {
  shows(moment(), moment(dead), ["ghost"]);
  shows(null, moment(dead), []);
  shows(moment({ screen: "meeting" }), moment({ screen: "verdict", alive: false, news: [0] }), ["ejected"]);
});

test("the last murder plays before the ending", () => {
  shows(moment(), moment({ ...dead, ...lost }), ["ghost", "win-murderer"]);
});

test("a latecomer still sees the alarm, the verdict and the ending", () => {
  shows(null, moment({ screen: "meeting", news: [2] }), ["meeting-bell"]);
  shows(null, moment({ screen: "meeting", news: [2, 3] }), ["body-found"]);
  shows(null, moment({ screen: "verdict", headline: "nobody" }), [undefined]);
  shows(null, moment({ screen: "over", headline: "household" }), ["win-household"]);
});

test("a guest is never shown who the murderers are when the evening begins", () => {
  const asked = [];
  const stage = new Stage({ act: (role, seat, mood) => asked.push([role, seat, mood]) && new Float32Array() });
  const [arrival] = scenesBetween(moment({ screen: "lobby" }), moment(), 0);
  for (const time of [0.5, 1, 1.5, 2, 3]) {
    stage.open(time, 1);
    arrival.draw(stage);
  }
  assert.ok(asked.every(([role, , mood]) => role !== Role.Mallet && mood !== Mood.Sly));
});

test("every scene draws cleanly from start to end on wide and narrow screens", () => {
  const evenings = [
    ...[0, 0.2, 0.4, 0.6, 0.8, 0.9].map((luck) => scenesBetween(moment(), moment(dead), luck)),
    scenesBetween(moment({ screen: "lobby" }), moment({ murderer: true, seat: 11 }), 0),
    ...[{ news: [2] }, { news: [2, 3] }].map((news) => scenesBetween(null, moment({ screen: "meeting", ...news }), 0)),
    ...["guilty", "innocent"].map((headline) =>
      scenesBetween(null, moment({ screen: "verdict", headline, news: [4] }), 0),
    ),
    scenesBetween(null, moment({ screen: "verdict", headline: "nobody" }), 0),
    ...["household", "murderers"].map((headline) => scenesBetween(null, moment({ screen: "over", headline }), 0)),
  ].flat();
  assert.equal(evenings.length, 14);
  for (const scene of evenings) {
    perform(scene, NARROWEST_VIEW);
    perform(scene, BROADEST_VIEW);
  }
});

test("a ring goes around a figure, far half first and nearest last", () => {
  const painted = [];
  const ring = { x: 0, y: 0, across: 2, deep: 1 };
  encircle(
    ring,
    [1.5, 4.7, 0.4, 5.9, 2.9],
    ({ y }) => painted.push(y),
    () => painted.push(0),
  );
  assert.equal(painted.length, 6);
  assert.equal(painted.indexOf(0), 2);
  assert.deepEqual(
    painted,
    painted.toSorted((one, other) => one - other),
  );
});
