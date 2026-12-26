import type { Cue, Take } from "./catalog.ts";

declare const FOLEY_FOLDER: string;
const quiet = 0.004;

export type Reel = { buffer: AudioBuffer; opening: number };

export async function thread(context: AudioContext, cue: Cue, take: Take): Promise<Reel> {
  const response = await fetch(`/${FOLEY_FOLDER}/${cue}-${take.toLowerCase()}.mp3`);
  if (!response.ok) throw new Error(cue + " is missing");
  const buffer = await context.decodeAudioData(await response.arrayBuffer());
  const first = buffer.getChannelData(0).findIndex((sample) => Math.abs(sample) > quiet);
  return { buffer, opening: Math.max(0, first) / buffer.sampleRate };
}
