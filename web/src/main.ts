import { Controls } from "./controls.ts";
import { Section } from "./dom.ts";
import { playEvening } from "./evening.ts";
import { fetchGame } from "./game-file.ts";
import { HudView } from "./hud.ts";
import { Manor } from "./manor.ts";
import { findInvitation, showNotice, type Invitation } from "./menu.ts";
import { refreshWhenRested } from "./refreshing.ts";
import { Renderer } from "./renderer.ts";
import { type Company, type Dial, enterRoom, partyFor, settleIn } from "./visiting.ts";
import { forbidZooming } from "./zooming.ts";

declare const SOUND_FILE: string;
declare const DOOR_FILE: string;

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

async function findCompany(invitation: Invitation, manor: Manor, root: HTMLElement): Promise<Company | null> {
  const banner = new Section(root, "banner");
  const settle = (dial: Dial): ReturnType<typeof settleIn> => settleIn(manor, root, banner, dial);
  if (invitation.kind === "together") return enterRoom(invitation.room, settle);
  if (invitation.kind !== "nearby") return prepareTable(invitation, manor);
  const door = (await import(DOOR_FILE)) as typeof import("./nearby/door.ts");
  const nearby = await door.openNearby(root, settle);
  return { line: nearby.line, party: partyFor(nearby.line, nearby.invitation) };
}

async function openManor(overlay: HTMLElement): Promise<void> {
  const loading = Manor.load(fetchGame());
  const invitation = await findInvitation(new URL(location.href), overlay);
  const manor = await loading;
  const company = await findCompany(invitation, manor, overlay);
  const canvas = requireElement("house", HTMLCanvasElement);
  const controls = new Controls(canvas, manor);
  const hud = new HudView(overlay, company?.party ?? null, (deed, choice) => controls.perform(deed, choice));
  const renderer = new Renderer(canvas, manor.labels(), () => manor.backdrop());
  document.documentElement.style.setProperty("--pictures", `url(${renderer.drawPictures(manor.pictures())})`);
  canvas.addEventListener("webglcontextlost", refreshWhenRested);
  playEvening({ manor, renderer, controls, hud, line: company?.line ?? null });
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
