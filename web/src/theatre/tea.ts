import { paintGhost, paintGiggling, type Pair, SIZE } from "./rogues.ts";
import { flash, GROUND, paintBurst, paintGlove, paintParlour, paintRays, paintShadow } from "./scenery.ts";
import { Mood, Role, type Stage } from "./stage.ts";
import { isDuring, mix, settle, share } from "./timing.ts";
import { paintSmoke } from "./rings.ts";
import type { Scene } from "./scene.ts";

function paintHost(stage: Stage, seat: number, pop: number): void {
  const { time } = stage;
  const retreat = settle(share(time, 2, 2.6));
  const x = mix(-1.9, -3, retreat);
  const pour = settle(share(time, 0.25, 0.5)) - settle(share(time, 1, 1.2));
  if (time > pop + 0.5) paintGiggling(stage, seat, x, 1);
  else {
    const mood = time < 1.3 ? Mood.Happy : Mood.Sly;
    paintShadow(stage, x, 1.8);
    stage.act(Role.Visitor, { seat, x, y: GROUND, size: SIZE, mood, gazeX: 1, turn: pour * 0.1 });
  }
  if (time > 1.3) return;
  stage.act(Role.Kettle, { x: -0.4, y: -0.2 - pour * 0.3, size: 0.95, turn: pour * 0.5 });
  paintGlove(stage, -1.05, 0);
  for (let drop = 0; drop < 5 * pour; drop += 1) {
    stage.disc(0.65, 0.1 + ((time * 5 + drop * 0.3) % 1.3), 0.2, 0x86d94a, 0.05);
  }
}

function paintDrinker(stage: Stage, seat: number, pop: number): void {
  const { time } = stage;
  if (time > pop) return;
  const sip = settle(share(time, 1.2, 1.4)) - settle(share(time, 1.8, 1.95));
  const swell = share(time, 2, pop);
  const throb = Math.sin(time * mix(10, 40, swell)) * 0.06 * swell;
  const mood = time < 1.95 ? Mood.Happy : Mood.Shocked;
  const x = 1.6 + throb * 2;
  paintShadow(stage, x, 1.8 + swell * 1.4);
  const body = { wide: 1 + swell * 0.75 + throb, tall: 1 + swell * 0.5 - throb };
  const y = GROUND - swell ** 2 * 0.9;
  stage.act(Role.Visitor, { seat, x, y, size: SIZE, ...body, mood, gazeX: -0.6, turn: sip * 0.2, hop: swell * 0.12 });
  if (time > 1.95) return;
  const cupX = mix(0.65, 1.45, sip);
  const cupY = mix(1.35, 0.95, sip);
  stage.act(Role.Dish, { x: cupX, y: cupY, size: 0.62, tall: 0.6, turn: sip * 0.5 });
  paintGlove(stage, cupX + 0.4, cupY + 0.1, 0.5);
}

function paintFlutter(stage: Stage, seat: number, pop: number): void {
  if (stage.time <= pop) return;
  const fall = share(stage.time, pop, pop + 0.6);
  const x = 1.6 + Math.sin(fall * 9) * 0.5 * (1 - fall);
  stage.act(Role.Fallen, { seat, x, y: mix(-0.6, GROUND + 0.4, fall), size: SIZE, wide: 1.3, tall: 0.45 });
}

function paintTeaParty(stage: Stage, { victim, killer }: Pair): void {
  const pop = 3;
  const { time } = stage;
  stage.look(share(time, 2, pop) * 0.7, 0, 1 + share(time, 1.9, pop) * 0.18 - share(time, pop, pop + 0.2) * 0.18);
  if (time > pop) stage.shake(0.35 * (1 - share(time, pop, pop + 0.5)));
  if (isDuring(time, 2, pop + 0.35)) paintRays(stage, 0x6fb03c, 0x2f6a30, 0.9);
  else paintParlour(stage, 0x36543a);
  paintHost(stage, killer, pop);
  paintDrinker(stage, victim, pop);
  if (isDuring(time, pop, pop + 0.25)) paintBurst(stage, 1.6, 0.2, 4 + (time - pop) * 9);
  paintSmoke(stage, { x: 1.6, y: 0.2, age: time - pop, spread: 3 }, () => paintFlutter(stage, victim, pop));
  paintGhost(stage, victim, 1.6, 3.7);
  flash(stage, pop);
}

export function teaScene(pair: Pair): Scene {
  return {
    seconds: 5,
    cues: [
      [0.3, "tea-stir"],
      [2, "wrong"],
      [2.95, "strike"],
      [3.75, "ghost"],
    ],
    draw: (stage) => paintTeaParty(stage, pair),
  };
}
