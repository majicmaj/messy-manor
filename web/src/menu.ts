import { button, element } from "./dom.ts";
import { inventRoomCode, roomExpectingYou, tidyRoomCode } from "./guest-book.ts";
import { nameInput } from "./name-input.ts";
import { isFromDisk } from "./whereabouts.ts";

export type Invitation =
  | { kind: "alone" | "nearby" }
  | { kind: "together"; room: string }
  | { kind: "scene"; name: string };

export async function findInvitation(address: URL, root: HTMLElement): Promise<Invitation> {
  const scene = address.searchParams.get("scene");
  if (scene) return { kind: "scene", name: scene };
  if (isFromDisk) return askForInvitation(root);
  if (address.hash) return { kind: "nearby" };
  const room = tidyRoomCode(address.pathname) || (await roomExpectingYou().catch(() => null));
  return room ? { kind: "together", room } : askForInvitation(root);
}

type Choose = (invitation: Invitation) => void;

function askForInvitation(root: HTMLElement): Promise<Invitation> {
  return new Promise((resolve) => {
    const choose: Choose = (invitation) => {
      menu.remove();
      resolve(invitation);
    };
    const solo = button("Solo", isFromDisk ? "primary" : "", true, () => choose({ kind: "alone" }));
    const ways = isFromDisk ? [solo] : [hostButton(choose), solo, ...friendlyWays(choose)];
    const menu = element("main", "menu card", element("h1", "", "Messy Manor"), nameInput(), ...ways);
    root.append(menu);
  });
}

function hostButton(choose: Choose): HTMLButtonElement {
  const host = button("Host", "primary", navigator.onLine, () => choose({ kind: "together", room: inventRoomCode() }));
  addEventListener("online", () => (host.disabled = false));
  return host;
}

const friendlyWays = (choose: Choose): HTMLElement[] => [
  button("Nearby", "", true, () => choose({ kind: "nearby" })),
  joinForm((room) => choose({ kind: "together", room })),
];

function joinForm(join: (room: string) => void): HTMLFormElement {
  const roomInput = element("input", "");
  roomInput.placeholder = "Code";
  roomInput.ariaLabel = "Room code";
  roomInput.maxLength = 4;
  const joinButton = button("Join", "", false, () => form.requestSubmit());
  roomInput.addEventListener("input", () => (joinButton.disabled = tidyRoomCode(roomInput.value) === ""));
  const form = element("form", "join", roomInput, joinButton);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const room = tidyRoomCode(roomInput.value);
    if (room) join(room);
  });
  return form;
}

export function showNotice(root: HTMLElement, title: string, label: string, target: string): HTMLElement {
  const notice = element(
    "main",
    "menu card",
    element("h1", "", title),
    button(label, "primary", true, () => location.assign(target)),
  );
  root.append(notice);
  return notice;
}
