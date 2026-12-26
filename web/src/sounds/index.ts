import { loopLead, loopSeconds, type Cue, type Take } from "./catalog.ts";
import { thread, type Reel } from "./reel.ts";
export { cues, type Cue, type Take } from "./catalog.ts";

type Options = { volume?: number; pan?: number; take?: Take; speed?: number | undefined; onEnded?: () => void };
export type Stop = () => void;

function mixer() {
  const context = new AudioContext();
  const master = context.createDynamicsCompressor();
  master.threshold.value = -10;
  master.knee.value = 7;
  master.ratio.value = 12;
  master.attack.value = 0.003;
  master.release.value = 0.16;
  master.connect(context.destination);
  return { context, master };
}

function roll(source: AudioBufferSourceNode, gain: AudioParam, { buffer, opening }: Reel, volume: number) {
  const now = source.context.currentTime;
  source.buffer = buffer;
  gain.setValueAtTime(0, now);
  gain.linearRampToValueAtTime(volume, now + (source.loop ? 0.024 : 0.002));
  source.start(now, source.loop ? loopLead : opening);
}

function fadeOut(context: AudioContext, source: AudioBufferSourceNode, gain: AudioParam) {
  const now = context.currentTime;
  gain.cancelScheduledValues(now);
  gain.setTargetAtTime(0, now, 0.006);
  source.stop(now + 0.035);
}

export class SoundBox {
  private audio?: ReturnType<typeof mixer>;
  private reels = new Map<string, Promise<Reel>>();
  private loops = new Map<Cue, Stop>();
  private stride = 0;

  unlock() {
    this.audio ??= mixer();
    const { context } = this.audio;
    if (context.state !== "running") void context.resume();
    return this.audio;
  }
  pause(isPaused: boolean) {
    const context = this.audio?.context;
    void (isPaused ? context?.suspend() : context?.resume());
  }
  prepare(cue: Cue, take: Take = "A") {
    const key = cue + take;
    const pending = this.reels.get(key) ?? thread(this.unlock().context, cue, take);
    this.reels.set(key, pending);
    pending.catch(() => this.reels.delete(key));
    return pending;
  }
  private speed(cue: Cue) {
    if (!cue.startsWith("step-")) return 1;
    this.stride = 1 - this.stride;
    return 0.93 + this.stride * 0.08 + Math.random() * 0.06;
  }
  private wire(pan: number, period: number, speed: number) {
    const { context, master } = this.unlock();
    const source = context.createBufferSource();
    const gain = context.createGain();
    const position = context.createStereoPanner();
    position.pan.value = Math.max(-1, Math.min(1, pan));
    source.loop = period > 0;
    source.loopStart = loopLead;
    source.loopEnd = loopLead + period;
    source.playbackRate.value = speed;
    source.connect(gain).connect(position).connect(master);
    return { context, source, gain: gain.gain };
  }
  private begin(cue: Cue, options: Options, period: number): Stop {
    const { volume = 1, pan = 0, take = "A", speed = this.speed(cue), onEnded } = options;
    const { context, source, gain } = this.wire(pan, period, speed);
    const finish = () => onEnded?.();
    let stopped = false;
    source.addEventListener("ended", finish);
    const start = (reel: Reel) => {
      if (!stopped) roll(source, gain, reel, volume);
    };
    this.prepare(cue, take).then(start, finish);
    return () => {
      if (!stopped && source.buffer) fadeOut(context, source, gain);
      stopped = true;
    };
  }
  play(cue: Cue, options: Options = {}) {
    return this.begin(cue, options, 0);
  }
  startLoop(cue: Cue, options: Options = {}): Stop {
    const period = loopSeconds[cue];
    if (!period) throw new Error(cue + " cannot loop");
    this.stopLoop(cue);
    const stop = this.begin(cue, options, period);
    const finish = () => {
      stop();
      if (this.loops.get(cue) === finish) this.loops.delete(cue);
    };
    this.loops.set(cue, finish);
    return finish;
  }
  stopLoop(cue: Cue) {
    this.loops.get(cue)?.();
  }
}
