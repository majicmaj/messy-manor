import assert from "node:assert/strict";
import { test } from "node:test";
import { cuesBetween, loopsDuring, noteSpeed, stepCue } from "../web/src/sounds/hearing.ts";

const calmHud = {
  screen: "roaming",
  headline: "",
  peril: "",
  alive: true,
  hiding: false,
  steps_done: 0,
  opportunity: "",
  pastime: "",
  floor: "wood",
  closed_doors: 0,
  dark_lamps: 0,
  falls: 0,
  wails: 0,
  people: [{ voted: false }],
};
const calmWork = { eyeX: 5, eyeY: 5, done: 0, isHolding: false, gauge: 0, heat: 0 };
const moment = (hud = {}, work = {}) => ({ hud: { ...calmHud, ...hud }, work: { ...calmWork, ...work } });
const hears = (before, now, expected) => assert.deepEqual(cuesBetween(before, now), expected);

test("a quiet moment makes no sound", () => {
  hears(moment(), moment(), []);
  assert.deepEqual(loopsDuring(moment(), false), []);
});

test("the evening announces itself", () => {
  hears(moment({ screen: "lobby" }), moment(), ["round-start"]);
  hears(moment(), moment({ screen: "meeting", headline: "body" }), ["body-found"]);
  hears(moment(), moment({ screen: "meeting", headline: "bell" }), ["meeting-bell"]);
  hears(moment({ screen: "meeting" }), moment({ screen: "meeting", people: [{ voted: true }] }), ["vote"]);
  hears(moment({ screen: "meeting" }), moment({ screen: "verdict", headline: "guilty" }), ["ejected"]);
  hears(moment({ screen: "meeting" }), moment({ screen: "verdict", headline: "nobody" }), []);
  hears(moment(), moment({ screen: "over", headline: "household" }), ["win-household"]);
  hears(moment(), moment({ screen: "over", headline: "murderers" }), ["win-murderer"]);
});

test("the house is heard only where the player stands", () => {
  hears(moment(), moment({ falls: 1 }), ["strike"]);
  hears(moment(), moment({ wails: 1 }), ["wail"]);
  hears(moment(), moment({ peril: "dark" }), ["lights-out"]);
  hears(moment({ peril: "dark" }), moment(), ["lights-on"]);
  hears(moment({ opportunity: "door" }), moment({ closed_doors: 4 }), ["door"]);
  hears(moment(), moment({ closed_doors: 4 }), []);
  hears(moment({ opportunity: "lamp" }), moment({ dark_lamps: 4 }), ["switch-flip"]);
  hears(moment(), moment({ hiding: true }), ["panel-crawl"]);
  hears(moment({ hiding: true }), moment({ hiding: true }, { eyeX: 20 }), ["panel-crawl"]);
});

test("mini-games answer the finger", () => {
  const books = { pastime: "Fixture.Bookshelf" };
  hears(moment(books), moment(books, { isHolding: true }), ["pick-up"]);
  hears(moment(books, { isHolding: true }), moment(books), ["put-down"]);
  hears(moment(books, { isHolding: true }), moment(books, { done: 1 }), ["book-slide"]);
  hears(moment(books, { done: 1 }), moment(books), ["wrong"]);
  const hearth = { pastime: "Fixture.Fireplace" };
  hears(moment(hearth), moment(hearth, { heat: 1 }), ["match-strike"]);
  assert.deepEqual(loopsDuring(moment(hearth, { done: 1 }), false), ["fire-crackle"]);
  assert.deepEqual(loopsDuring(moment({ pastime: "Fixture.Plants" }), true), ["water-pour"]);
  assert.deepEqual(loopsDuring(moment({ pastime: "Fixture.Plants" }), false), []);
});

test("engines run while they are held and feet follow the floor", () => {
  const mowing = { pastime: "Fixture.Lawn", floor: "grass" };
  hears(moment(), moment(mowing), ["pick-up"]);
  assert.deepEqual(loopsDuring(moment(mowing), false), ["mower"]);
  assert.equal(stepCue(moment(mowing).hud), "step-grass");
  assert.equal(stepCue(moment({ alive: false }).hud), null);
  assert.equal(stepCue(moment({ pastime: "Fixture.Sink" }).hud), null);
  assert.deepEqual(loopsDuring(moment({ peril: "fire" }), false), ["fire-alarm"]);
  assert.deepEqual(loopsDuring(moment({ peril: "fire", screen: "meeting" }), false), []);
});

test("the router, the clock and the piano answer in kind", () => {
  const router = { pastime: "Fixture.Router" };
  hears(moment(router), moment(router, { done: 1 }), ["switch-flip"]);
  hears(moment(router, { done: 1, heat: 1 }), moment(router, { done: 1, heat: 2 }), ["tap"]);
  hears(moment(router, { done: 1, heat: 2 }), moment(router, { heat: -1 }), ["wrong"]);
  const clock = { pastime: "Fixture.GrandClock" };
  hears(moment(clock), moment(clock, { heat: -1 }), ["wrong"]);
  hears(moment(clock, { heat: -1 }), moment(clock, { heat: -0.5 }), []);
  assert.deepEqual(loopsDuring(moment(clock), false), ["clock-tick"]);
  const piano = { pastime: "Fixture.Piano" };
  hears(moment(piano, { heat: 1 }), moment(piano, { heat: 3 }), ["piano-note"]);
  assert.equal(noteSpeed(moment(piano, { heat: 4 }).work), 2);
});
