import { button, element } from "./dom.ts";
import { inventRoomCode, roomExpectingYou, tidyRoomCode } from "./guest-book.ts";

export type Invitation = { kind: "alone" } | { kind: "together"; room: string } | { kind: "scene"; name: string };

export async function findInvitation(address: URL, root: HTMLElement): Promise<Invitation> {
  const scene = address.searchParams.get("scene");
  if (scene) return { kind: "scene", name: scene };
  const room = tidyRoomCode(address.pathname) || (await roomExpectingYou().catch(() => null));
  return room ? { kind: "together", room } : askForInvitation(root);
}

function askForInvitation(root: HTMLElement): Promise<Invitation> {
  return new Promise((resolve) => {
    const choose = (invitation: Invitation): void => {
      menu.remove();
      resolve(invitation);
    };
    const menu = element(
      "main",
      "menu card",
      element("h1", "", "Messy Manor"),
      element("p", "quiet", "Do your chores. Mind the murderer."),
      button("Host a game with friends", "primary", true, () => choose({ kind: "together", room: inventRoomCode() })),
      button("Play with bots", "", true, () => choose({ kind: "alone" })),
      joinForm((room) => choose({ kind: "together", room })),
      element("p", "quiet hint", "Walk with WASD or by dragging. E uses, M opens the map."),
    );
    root.append(menu);
  });
}

function joinForm(join: (room: string) => void): HTMLFormElement {
  const roomInput = element("input", "");
  roomInput.placeholder = "Room code";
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

export function showNotice(root: HTMLElement, title: string, detail: string, label: string, target: string): void {
  root.append(
    element(
      "main",
      "menu card",
      element("h1", "", title),
      element("p", "quiet", detail),
      button(label, "primary", true, () => location.assign(target)),
    ),
  );
}
