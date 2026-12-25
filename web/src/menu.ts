import { button, element } from "./dom.ts";
import { guestName, inventRoomCode, rememberName, roomExpectingYou, tidyRoomCode } from "./guest-book.ts";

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
      nameInput(),
      button("Host", "primary", true, () => choose({ kind: "together", room: inventRoomCode() })),
      button("Solo", "", true, () => choose({ kind: "alone" })),
      joinForm((room) => choose({ kind: "together", room })),
    );
    root.append(menu);
  });
}

function nameInput(): HTMLInputElement {
  const input = element("input", "");
  input.placeholder = "Name";
  input.ariaLabel = "Name";
  input.autocomplete = "given-name";
  input.maxLength = 16;
  input.value = guestName();
  input.addEventListener("input", () => rememberName(input.value));
  return input;
}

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

export function showNotice(root: HTMLElement, title: string, label: string, target: string): void {
  root.append(
    element(
      "main",
      "menu card",
      element("h1", "", title),
      button(label, "primary", true, () => location.assign(target)),
    ),
  );
}
