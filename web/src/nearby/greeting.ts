export const Greeting = { Invitation: 1, Reply: 2 } as const;

export interface Spot {
  address: string;
  port: number;
}

export interface Greeting {
  kind: number;
  edition: string;
  tag: number;
  user: string;
  password: string;
  fingerprint: number[];
  spots: Spot[];
}

const EDITION_LENGTH = 8;
const FINGERPRINT_LENGTH = 32;
const AddressKind = { Hidden: 0, Short: 4, Long: 6 } as const;
const HIDDEN_ENDING = ".local";
const addressLengths: Record<number, number> = {
  [AddressKind.Hidden]: 16,
  [AddressKind.Short]: 4,
  [AddressKind.Long]: 16,
};

const hexPairs = (digits: string): number[] => (digits.match(/../g) ?? []).map((pair) => parseInt(pair, 16));
const toHex = (bytes: number[]): string => bytes.map((byte) => byte.toString(16).padStart(2, "0")).join("");
const word = (value: number): number[] => [value >> 8, value & 255];
const phrase = (text: string): number[] => [text.length, ...new TextEncoder().encode(text)];

function longAddressBytes(address: string): number[] {
  const [head = "", tail = ""] = address.split("::").map((half) => half.split(":").filter(Boolean));
  const filler = Array.from({ length: 8 - head.length - tail.length }, () => "0");
  return hexPairs([...head, ...filler, ...tail].map((group) => group.padStart(4, "0")).join(""));
}

function addressBytes(address: string): number[] {
  if (address.endsWith(HIDDEN_ENDING)) {
    return [AddressKind.Hidden, ...hexPairs(address.slice(0, -HIDDEN_ENDING.length).replaceAll("-", ""))];
  }
  if (address.includes(":")) return [AddressKind.Long, ...longAddressBytes(address)];
  return [AddressKind.Short, ...address.split(".").map(Number)];
}

function nameAddress(kind: number, bytes: number[]): string {
  if (kind === AddressKind.Short) return bytes.join(".");
  const digits = toHex(bytes);
  if (kind === AddressKind.Long) return (digits.match(/.{4}/g) ?? []).join(":");
  return digits.replace(/^(.{8})(.{4})(.{4})(.{4})(.{12})$/, "$1-$2-$3-$4-$5") + HIDDEN_ENDING;
}

export function sealGreeting(greeting: Greeting): string {
  const { kind, edition, tag, user, password, fingerprint, spots } = greeting;
  const heading = [kind, ...hexPairs(edition.slice(0, EDITION_LENGTH)), ...word(tag)];
  const places = spots.flatMap(({ address, port }) => [...addressBytes(address), ...word(port)]);
  const bytes = [...heading, ...phrase(user), ...phrase(password), ...fingerprint, spots.length, ...places];
  return btoa(String.fromCharCode(...bytes))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");
}

export function openGreeting(seal: string): Greeting | null {
  try {
    return readGreeting(atob(seal.replaceAll("-", "+").replaceAll("_", "/")));
  } catch {
    return null;
  }
}

function readGreeting(letters: string): Greeting | null {
  const bytes = Array.from(letters, (letter) => letter.charCodeAt(0));
  let place = 0;
  const take = (length: number): number[] => {
    if (place + length > bytes.length) throw new RangeError("The greeting is torn");
    place += length;
    return bytes.slice(place - length, place);
  };
  const takeOne = (): number => take(1)[0] ?? 0;
  const takeWord = (): number => takeOne() * 256 + takeOne();
  const takePhrase = (): string => String.fromCharCode(...take(takeOne()));
  const heading = { kind: takeOne(), edition: toHex(take(EDITION_LENGTH / 2)), tag: takeWord() };
  const secrets = { user: takePhrase(), password: takePhrase(), fingerprint: take(FINGERPRINT_LENGTH) };
  const spots = Array.from({ length: takeOne() }, () => {
    const kind = takeOne();
    return { address: nameAddress(kind, take(addressLengths[kind] ?? Infinity)), port: takeWord() };
  });
  return place === bytes.length && spots.length > 0 ? { ...heading, ...secrets, spots } : null;
}
