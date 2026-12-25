import type { RoomLine } from "./room-line.ts";
import type { Controls } from "./controls.ts";
import type { HudView } from "./hud.ts";
import type { Manor } from "./manor.ts";
import type { Renderer } from "./renderer.ts";

const TICK_MILLISECONDS = 1000 / 30;
const MOST_TICKS_PER_FRAME = 4;

export interface EveningParts {
  manor: Manor;
  renderer: Renderer;
  controls: Controls;
  hud: HudView;
  line: RoomLine | null;
}

export function playEvening(parts: EveningParts): void {
  const { manor, renderer, controls, hud, line } = parts;
  let previousTime = performance.now();
  let owedTime = 0;

  function advanceTick(): void {
    if (line && !line.isLive) return;
    const order = manor.order(controls.nextIntent());
    if (order.length > 0) line?.send(order);
  }

  function showFrame(time: number): void {
    const elapsed = Math.max(time - previousTime, 0);
    previousTime = time;
    owedTime = Math.min(owedTime + elapsed, TICK_MILLISECONDS * MOST_TICKS_PER_FRAME);
    while (owedTime >= TICK_MILLISECONDS) {
      owedTime -= TICK_MILLISECONDS;
      advanceTick();
    }
    const freshHud = manor.freshHud();
    if (freshHud) hud.show(freshHud);
    renderer.draw(manor.paint(elapsed / 1000, owedTime / TICK_MILLISECONDS, renderer.aspect));
    requestAnimationFrame(showFrame);
  }

  requestAnimationFrame(showFrame);
}
