import { Controls } from "./controls.ts";
import { Section } from "./dom.ts";
import { playEvening } from "./evening.ts";
import { fetchGame } from "./game-file.ts";
import { HudView } from "./hud.ts";
import { Manor } from "./manor.ts";
import { findInvitation, showNotice, type Invitation } from "./menu.ts";
import { refreshWhenRested } from "./refreshing.ts";
import { Renderer } from "./renderer.ts";
import { enterRoom, partyFor } from "./visiting.ts";
import { forbidZooming } from "./zooming.ts";

declare const SOUND_FILE: string;

const LARGEST_SEED = 2 ** 31;

function requireElement<Kind extends HTMLElement>(id: string, kind: new () => Kind): Kind {
  const found = document.getElementById(id);
  if (!(found instanceof kind)) throw new Error(`Missing #${id}`);
  return found;
}

function prepareTable(invitation: Invitation, manor: Manor): null {
  if (invitation.kind === "alone") manor.host(Math.floor(Math.random() * LARGEST_SEED));
  if (invitation.kind === "scene" && !manor.stage(invitation.name)) {
    throw new Error(`No scene named ${invitation.name}`);
  }
  return null;
}

async function openManor(overlay: HTMLElement): Promise<void> {
  const loading = Manor.load(fetchGame());
  const banner = new Section(overlay, "banner");
  const invitation = await findInvitation(new URL(location.href), overlay);
  const room = invitation.kind === "together" ? invitation.room : null;
  const manor = await loading;
  const line = room ? await enterRoom(room, manor, overlay, banner) : prepareTable(invitation, manor);
  const canvas = requireElement("house", HTMLCanvasElement);
  const controls = new Controls(canvas, manor);
  const hud = new HudView(overlay, room && line ? partyFor(room, line) : null, (deed, choice) =>
    controls.perform(deed, choice),
  );
  const renderer = new Renderer(canvas, manor.labels(), () => manor.backdrop());
  document.documentElement.style.setProperty("--pictures", `url(${renderer.drawPictures(manor.pictures())})`);
  canvas.addEventListener("webglcontextlost", refreshWhenRested);
  playEvening({ manor, renderer, controls, hud, line });
  strikeUpBand(manor, renderer, overlay).catch(console.warn);
}

async function strikeUpBand(manor: Manor, renderer: Renderer, overlay: HTMLElement): Promise<void> {
  const band = (await import(SOUND_FILE)) as typeof import("./sounds/band.ts");
  band.playAlong(manor, renderer, overlay);
}

forbidZooming();
const overlay = requireElement("overlay", HTMLDivElement);
openManor(overlay).catch((problem: unknown) => {
  console.error(problem);
  showNotice(overlay, "Manor closed", "Retry", location.href);
});
