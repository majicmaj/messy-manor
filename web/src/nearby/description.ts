import { Greeting, type Spot } from "./greeting.ts";

const MOST_SPOTS = 4;
const HIGHEST_PRIORITY = 2_113_937_151;
const CANDIDATE = /^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gim;
const LINK_LOCAL = /^(fe80|169\.254|127\.|::1$)/i;

type Secrets = Pick<Greeting, "user" | "password" | "fingerprint" | "spots">;

const lineOf = (description: string, name: string): string =>
  new RegExp(`^a=${name}:(.*)$`, "m").exec(description)?.[1]?.trim() ?? "";

const NEAREST = [/^(192\.168|10|172\.(1[6-9]|2\d|3[01]))\./, /\.local$/, /^\d+\./];

function distanceTo({ address }: Spot): number {
  const place = NEAREST.findIndex((range) => range.test(address));
  return place < 0 ? NEAREST.length : place;
}

function spotsIn(description: string): Spot[] {
  const spots = Array.from(description.matchAll(CANDIDATE), ([, address = "", port]) => ({
    address,
    port: Number(port),
  })).filter(({ address }) => !LINK_LOCAL.test(address));
  return spots.toSorted((one, other) => distanceTo(one) - distanceTo(other)).slice(0, MOST_SPOTS);
}

export function secretsIn(description: string): Secrets {
  const fingerprint = lineOf(description, "fingerprint").replace(/^sha-256 /i, "");
  return {
    user: lineOf(description, "ice-ufrag"),
    password: lineOf(description, "ice-pwd"),
    fingerprint: fingerprint.split(":").map((pair) => parseInt(pair, 16)),
    spots: spotsIn(description),
  };
}

export function describe({ kind, tag, user, password, fingerprint, spots }: Greeting): RTCSessionDescriptionInit {
  const isInvitation = kind === Greeting.Invitation;
  const print = fingerprint.map((byte) => byte.toString(16).padStart(2, "0").toUpperCase()).join(":");
  const lines = [
    "v=0",
    `o=- ${tag + 1} 2 IN IP4 127.0.0.1`,
    "s=-",
    "t=0 0",
    "a=group:BUNDLE 0",
    "m=application 9 UDP/DTLS/SCTP webrtc-datachannel",
    "c=IN IP4 0.0.0.0",
    `a=ice-ufrag:${user}`,
    `a=ice-pwd:${password}`,
    `a=fingerprint:sha-256 ${print}`,
    `a=setup:${isInvitation ? "actpass" : "active"}`,
    "a=mid:0",
    "a=sctp-port:5000",
    "a=max-message-size:262144",
    ...spots.map(
      ({ address, port }, place) =>
        `a=candidate:${place + 1} 1 udp ${HIGHEST_PRIORITY - place} ${address} ${port} typ host`,
    ),
  ];
  return { type: isInvitation ? "offer" : "answer", sdp: `${lines.join("\r\n")}\r\n` };
}
