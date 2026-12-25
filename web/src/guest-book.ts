const GUEST_ENTRY = "manor-guest";
const NAME_ENTRY = "manor-name";
const ROOM_ENTRY = "manor-room";
const ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ";
const ROOM_LENGTH = 4;

export function guestKey(): string {
  const known = localStorage.getItem(GUEST_ENTRY);
  if (known) return known;
  const [fresh = 1n] = crypto.getRandomValues(new BigUint64Array(1));
  localStorage.setItem(GUEST_ENTRY, String(fresh));
  return String(fresh);
}

export function guestName(): string {
  return localStorage.getItem(NAME_ENTRY) ?? "";
}

export function rememberName(name: string): void {
  localStorage.setItem(NAME_ENTRY, name.trim());
}

export function inventRoomCode(): string {
  const picks = crypto.getRandomValues(new Uint8Array(ROOM_LENGTH));
  return Array.from(picks, (pick) => ROOM_ALPHABET[pick % ROOM_ALPHABET.length]).join("");
}

export function tidyRoomCode(text: string): string {
  return text
    .toUpperCase()
    .replaceAll(/[^A-Z]/g, "")
    .slice(0, ROOM_LENGTH);
}

export function rememberRoom(room: string): void {
  localStorage.setItem(ROOM_ENTRY, room);
}

export function forgetRoom(): void {
  localStorage.removeItem(ROOM_ENTRY);
}

export async function roomExpectingYou(): Promise<string | null> {
  const room = localStorage.getItem(ROOM_ENTRY);
  if (!room) return null;
  const response = await fetch(`/table/${room}?guest=${guestKey()}`);
  const { isExpected } = response.ok ? ((await response.json()) as { isExpected: boolean }) : { isExpected: false };
  if (!isExpected) forgetRoom();
  return isExpected ? room : null;
}
