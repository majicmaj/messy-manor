import type { Hud } from "../hud-model.ts";
import { alarmScene } from "./alarms.ts";
import { arrivalScene } from "./arrivals.ts";
import { endingScene } from "./endings.ts";
import { murderScene } from "./murders.ts";
import type { Scene } from "./scene.ts";
import { sentenceScene } from "./verdicts.ts";

function openingScene(hud: Hud): Scene {
  const { seat, people, murderer } = hud;
  const others = people.filter((person) => person.seat !== seat);
  return arrivalScene({
    seat,
    isMurderer: murderer,
    others: others.map((person) => person.seat),
    accomplices: murderer ? others.filter((person) => person.murderer).map((person) => person.seat) : [],
  });
}

function meetingScene({ news, people }: Hud): Scene {
  const [caller = 0, victim = null] = news;
  const others = people.filter(({ seat, dead }) => !dead && seat !== caller).map(({ seat }) => seat);
  return alarmScene({ caller, victim, others });
}

function verdictScene({ news, headline, people }: Hud): Scene {
  const banished = news[0] ?? null;
  const others = people.filter(({ seat, dead }) => !dead && seat !== banished).map(({ seat }) => seat);
  return sentenceScene({ banished, isGuilty: headline === "guilty", others });
}

function finalScene({ headline, people }: Hud): Scene {
  const seatsOf = (isMurderer: boolean): number[] =>
    people.filter(({ murderer }) => murderer === isMurderer).map(({ seat }) => seat);
  return endingScene({
    guests: seatsOf(false),
    murderers: seatsOf(true),
    isMurderous: headline === "murderers",
  });
}

function sceneOfScreen(before: Hud | null, hud: Hud): Scene | null {
  if (hud.screen === before?.screen) return null;
  if (hud.screen === "meeting") return meetingScene(hud);
  if (hud.screen === "verdict") return verdictScene(hud);
  if (hud.screen === "over") return finalScene(hud);
  const isOpening = hud.screen === "roaming" && (before?.screen === "lobby" || before?.screen === "over");
  return isOpening ? openingScene(hud) : null;
}

export function scenesBetween(before: Hud | null, hud: Hud, luck: number): Scene[] {
  const isSlain = before?.alive && !hud.alive && hud.killer !== null;
  const murder = isSlain && hud.killer !== null ? murderScene({ victim: hud.seat, killer: hud.killer }, luck) : null;
  return [murder, sceneOfScreen(before, hud)].filter((scene) => scene !== null);
}
