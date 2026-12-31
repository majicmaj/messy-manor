import { describe, secretsIn } from "./description.ts";
import { Greeting } from "./greeting.ts";

declare const EDITION: string;

const GATHERING_MILLISECONDS = 2000;
const DOORSTEP_MILLISECONDS = 8000;
const LARGEST_TAG = 65_536;

export const thisEdition = EDITION.slice(0, 8);

export interface Pairing {
  connection: RTCPeerConnection;
  lane: RTCDataChannel;
  greeting: Greeting;
}

function openLane(): Omit<Pairing, "greeting"> {
  const connection = new RTCPeerConnection();
  const lane = connection.createDataChannel("manor", { negotiated: true, id: 0 });
  lane.binaryType = "arraybuffer";
  return { connection, lane };
}

function hasGathered(connection: RTCPeerConnection): Promise<void> {
  return new Promise((resolve) => {
    const check = (): void => {
      if (connection.iceGatheringState === "complete") resolve();
    };
    connection.addEventListener("icegatheringstatechange", check);
    setTimeout(resolve, GATHERING_MILLISECONDS);
    check();
  });
}

async function greet(connection: RTCPeerConnection, kind: number, tag: number): Promise<Greeting> {
  await connection.setLocalDescription();
  await hasGathered(connection);
  return { kind, edition: thisEdition, tag, ...secretsIn(connection.localDescription?.sdp ?? "") };
}

export async function invite(): Promise<Pairing> {
  const opened = openLane();
  const tag = Math.floor(Math.random() * LARGEST_TAG);
  return { ...opened, greeting: await greet(opened.connection, Greeting.Invitation, tag) };
}

export async function replyTo(invitation: Greeting): Promise<Pairing> {
  const opened = openLane();
  await opened.connection.setRemoteDescription(describe(invitation));
  return { ...opened, greeting: await greet(opened.connection, Greeting.Reply, invitation.tag) };
}

export async function admit({ connection, lane }: Pairing, reply: Greeting): Promise<void> {
  const isOpen = new Promise((resolve) => lane.addEventListener("open", resolve));
  await connection.setRemoteDescription(describe(reply));
  await Promise.race([isOpen, new Promise((resolve) => setTimeout(resolve, DOORSTEP_MILLISECONDS))]);
}
