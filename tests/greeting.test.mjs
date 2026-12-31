import assert from "node:assert/strict";
import { test } from "node:test";
import { describe, secretsIn } from "../web/src/nearby/description.ts";
import { Greeting, openGreeting, sealGreeting } from "../web/src/nearby/greeting.ts";

const LONGEST_SEAL = 260;
const candidate = (address, port) => `a=candidate:1 1 udp 2113937151 ${address} ${port} typ host generation 0`;
const print = Array.from({ length: 32 }, (_, byte) => (byte + 200).toString(16).toUpperCase().slice(-2)).join(":");
const phone = [
  "a=ice-ufrag:us6U",
  "a=ice-pwd:sZpFdFdZL04UkWuq70iF/Jlk",
  `a=fingerprint:sha-256 ${print}`,
  candidate("2001:db8::7:1", 50001),
  candidate("100.71.3.9", 50002),
  candidate("fe80::1", 50003),
  candidate("415ffb16-6476-4360-9f26-564ddacac658.local", 50004),
  candidate("169.254.8.8", 50005),
  candidate("172.20.10.1", 50006),
  "a=candidate:2 1 tcp 1 172.20.10.1 9 typ host tcptype active",
].join("\r\n");
const greeting = { kind: Greeting.Invitation, edition: "0a1b2c3d", tag: 65_535, ...secretsIn(phone) };

test("a phone lists its hotspot address first and leaves out useless ones", () => {
  assert.deepEqual(
    greeting.spots.map(({ port }) => port),
    [50006, 50004, 50002, 50001],
  );
});

test("a greeting survives the trip through a code small enough to scan", () => {
  const seal = sealGreeting(greeting);
  const opened = openGreeting(seal);
  assert.ok(seal.length < LONGEST_SEAL, `${seal.length} letters`);
  assert.deepEqual({ ...opened, spots: opened.spots.slice(0, 3) }, { ...greeting, spots: greeting.spots.slice(0, 3) });
  assert.equal(opened.spots[3].address, "2001:0db8:0000:0000:0000:0000:0007:0001");
  assert.deepEqual(secretsIn(describe(opened).sdp), secretsIn(describe(openGreeting(sealGreeting(opened))).sdp));
});

test("anything else in front of the camera is ignored", () => {
  const seal = sealGreeting(greeting);
  for (const text of ["", "https://example.com", seal.slice(0, -4), `${seal}AAAA`, "WIFI:S:Manor;;"]) {
    assert.equal(openGreeting(text), null, text);
  }
});
