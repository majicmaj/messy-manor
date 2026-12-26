import type { Hud } from "../hud-model.ts";
import type { Fingerwork } from "../manor.ts";
import type { Cue } from "./catalog.ts";

export type Moment = { hud: Hud; work: Fingerwork };

const finished: Record<string, Cue> = {
  SortingTable: "laundry-drop",
  Dryer: "laundry-drop",
  HenHouse: "egg-catch",
  Kettle: "tea-stir",
  Bookshelf: "book-slide",
  LogPile: "log-drop",
  Photos: "photo-straighten",
  Bathtub: "splash",
  FishTank: "splash",
  Wardrobe: "cloth-fold",
  ToyBox: "toy-block",
  CutleryDrawer: "cutlery-clink",
  DiningTable: "dish-place",
  Trunk: "heirloom-chime",
  FuseBox: "switch-flip",
  Router: "switch-flip",
  GrandClock: "clock-strike",
  Stove: "flame-pat",
  Curtains: "flame-pat",
};
const steady: Record<string, Cue> = {
  Sink: "scrub",
  Mirror: "scrub",
  WineRack: "dust",
  Armour: "dust",
  Plants: "water-pour",
  Kettle: "kettle-pour",
};
const carried = new Set([
  "SortingTable",
  "Dryer",
  "Bookshelf",
  "LogPile",
  "Bathtub",
  "ToyBox",
  "CutleryDrawer",
  "DiningTable",
  "Trunk",
  "Kettle",
]);
const blazing = new Set(["Stove", "Curtains"]);
const engines: Record<string, Cue> = { Vacuum: "vacuum", Lawn: "mower" };
const patient = new Set(["Router", "GrandClock", "Piano"]);
const crawlDistance = 3;
const keySemitones = [0, 4, 7, 12];

export const pastimeOf = ({ pastime }: Hud): string => pastime.replace("Fixture.", "");
const voices = ({ people }: Hud): number => people.filter(({ voted }) => voted).length;

const arrivals: Partial<Record<`${Hud["screen"]} ${Hud["headline"]}`, Cue>> = {
  "meeting body": "body-found",
  "meeting bell": "meeting-bell",
  "verdict guilty": "ejected",
  "verdict innocent": "ejected",
  "over household": "win-household",
  "over murderers": "win-murderer",
};

function sceneCues(before: Hud, now: Hud): (Cue | undefined | false)[] {
  if (before.screen === now.screen) return [now.screen === "meeting" && voices(now) > voices(before) && "vote"];
  const isOpening = now.screen === "roaming" && ["lobby", "over"].includes(before.screen);
  return [isOpening && "round-start", arrivals[`${now.screen} ${now.headline}`]];
}

function lightCue(before: Hud, now: Hud): Cue | false {
  const [wasDark, isDark] = [before.peril === "dark", now.peril === "dark"];
  return wasDark !== isDark && (isDark ? "lights-out" : "lights-on");
}

function houseCues(before: Hud, now: Hud): (Cue | false)[] {
  const isNear = (thing: Hud["opportunity"]): boolean => [before.opportunity, now.opportunity].includes(thing);
  return [
    now.falls > before.falls && "strike",
    now.wails > before.wails && "wail",
    now.closed_doors !== before.closed_doors && isNear("door") && "door",
    now.dark_lamps !== before.dark_lamps && isNear("lamp") && "switch-flip",
    now.steps_done > before.steps_done && "chore-done",
    lightCue(before, now),
  ];
}

function engineCues(before: Hud, now: Hud): (Cue | false)[] {
  const wasRunning = pastimeOf(before) in engines;
  const isRunning = pastimeOf(now) in engines;
  return [isRunning && !wasRunning && "pick-up", wasRunning && !isRunning && "put-down"];
}

function crawlCue(before: Moment, now: Moment): Cue | false {
  const leap = Math.hypot(now.work.eyeX - before.work.eyeX, now.work.eyeY - before.work.eyeY);
  const hasCrawled = now.hud.hiding && leap > crawlDistance;
  return (before.hud.hiding !== now.hud.hiding || hasCrawled) && "panel-crawl";
}

function gripCue(pastime: string, before: Fingerwork, now: Fingerwork): Cue | false {
  if (before.isHolding === now.isHolding || now.done !== before.done) return false;
  if (blazing.has(pastime)) return now.isHolding && "flame-pat";
  if (!carried.has(pastime)) return false;
  return now.isHolding ? "pick-up" : "put-down";
}

export const noteSpeed = ({ heat }: Fingerwork): number => 2 ** ((keySemitones[heat - 1] ?? 0) / 12);

function patienceCue(pastime: string, before: Fingerwork, now: Fingerwork): Cue | false {
  if (!patient.has(pastime) || now.heat === before.heat) return false;
  if (now.heat < 0) return before.heat >= 0 && "wrong";
  if (now.heat <= 0 || pastime === "GrandClock") return false;
  return pastime === "Piano" ? "piano-note" : "tap";
}

function pastimeCues(before: Moment, now: Moment): (Cue | false | undefined)[] {
  const pastime = pastimeOf(now.hud);
  if (pastime === "" || pastime !== pastimeOf(before.hud)) return [];
  return [
    now.work.done > before.work.done && finished[pastime],
    now.work.done < before.work.done && "wrong",
    pastime === "Fireplace" && before.work.heat <= 0 && now.work.heat > 0 && "match-strike",
    gripCue(pastime, before.work, now.work),
    patienceCue(pastime, before.work, now.work),
  ];
}

export function cuesBetween(before: Moment, now: Moment): Cue[] {
  const scene = sceneCues(before.hud, now.hud);
  const isRoaming = before.hud.screen === "roaming" && now.hud.screen === "roaming";
  const house = isRoaming
    ? [
        ...houseCues(before.hud, now.hud),
        ...engineCues(before.hud, now.hud),
        crawlCue(before, now),
        ...pastimeCues(before, now),
      ]
    : [];
  return [...new Set([...scene, ...house].filter((cue) => typeof cue === "string"))];
}

export function loopsDuring({ hud, work }: Moment, isProgressing: boolean): Cue[] {
  if (hud.screen !== "roaming") return [];
  const pastime = pastimeOf(hud);
  const loops: (Cue | false | undefined)[] = [
    engines[pastime],
    isProgressing && steady[pastime],
    pastime === "GrandClock" && "clock-tick",
    hud.peril === "fire" && "fire-alarm",
    pastime === "Fireplace" && work.done > 0 && "fire-crackle",
  ];
  return loops.filter((cue) => typeof cue === "string");
}

export function stepCue({ screen, alive, hiding, floor, pastime }: Hud): Cue | null {
  const isAfoot =
    screen === "roaming" && alive && !hiding && (pastime === "" || pastimeOf({ pastime } as Hud) in engines);
  return isAfoot ? `step-${floor}` : null;
}
