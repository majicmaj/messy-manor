import { connect, inventRoomCode, type Connection } from "./connection.ts";
import { Controls } from "./controls.ts";
import { playEvening } from "./evening.ts";
import { HudView } from "./hud.ts";
import { Manor } from "./manor.ts";
import { askForInvitation, invitationFromAddress, showNotice, type Invitation } from "./menu.ts";
import { Renderer } from "./renderer.ts";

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

function joinRoom(room: string, manor: Manor, overlay: HTMLElement): Promise<Connection> {
  history.replaceState(null, "", `?room=${room}`);
  manor.visit();
  return connect(
    room,
    (report) => manor.hear(report),
    () => showNotice(overlay, "The line went dead", "Your seat has been handed to a bot."),
  );
}

async function openManor(overlay: HTMLElement): Promise<void> {
  const loading = Manor.load(fetch("/manor.wasm"));
  const invitation = invitationFromAddress(new URL(location.href)) ?? (await askForInvitation(overlay));
  const room = invitation.kind === "together" ? invitation.room || inventRoomCode() : null;
  const manor = await loading;
  const connection = room ? await joinRoom(room, manor, overlay) : prepareTable(invitation, manor);
  const canvas = requireElement("house", HTMLCanvasElement);
  const controls = new Controls(canvas, manor);
  const hud = new HudView(overlay, room, (deed, choice) => controls.perform(deed, choice));
  const renderer = new Renderer(canvas, manor.labels(), () => manor.backdrop());
  canvas.addEventListener("webglcontextlost", () => location.reload());
  playEvening({ manor, renderer, controls, hud, connection });
}

const overlay = requireElement("overlay", HTMLDivElement);
openManor(overlay).catch((problem: unknown) => {
  showNotice(overlay, "The manor is closed", problem instanceof Error ? problem.message : String(problem));
});
