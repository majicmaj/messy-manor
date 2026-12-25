import { recipe, type Cue, type Take } from "./catalog.ts";
import { render } from "./render.ts";
export { cues, type Cue, type Take } from "./catalog.ts";

type Options = { volume?: number; pan?: number; take?: Take; onEnded?: () => void };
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

export class SoundBox {
  private audio?: ReturnType<typeof mixer>;
  private buffers = new Map<string, Promise<AudioBuffer>>();
  private loops = new Map<Cue, Stop>();
  private stride = 0;

  unlock() {
    this.audio ??= mixer();
    const { context } = this.audio;
    if (context.state !== "running") void context.resume();
    return this.audio;
  }
  private buffer(cue: Cue, take: Take) {
    const key = cue + take;
    const pending = this.buffers.get(key) ?? render(cue, take);
    this.buffers.set(key, pending);
    return pending;
  }
  private speed(cue: Cue) {
    if (!cue.startsWith("step-")) return 1;
    this.stride = 1 - this.stride;
    return 0.93 + this.stride * 0.08 + Math.random() * 0.06;
  }
  private begin(cue: Cue, options: Options, loop: boolean): Stop {
    const { context, master } = this.unlock();
    const { volume = 1, pan = 0, take = "A", onEnded } = options;
    let stopped = false;
    const source = context.createBufferSource();
    const gain = context.createGain();
    const position = context.createStereoPanner();
    position.pan.value = Math.max(-1, Math.min(1, pan));
    source.loop = loop;
    source.playbackRate.value = this.speed(cue);
    source.addEventListener("ended", () => onEnded?.());
    void this.buffer(cue, take).then((buffer) => {
      if (stopped) return;
      source.buffer = buffer;
      source.connect(gain).connect(position).connect(master);
      const now = context.currentTime;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(volume, now + (loop ? 0.024 : 0.002));
      source.start(now);
    });
    return () => {
      if (stopped) return;
      stopped = true;
      if (!source.buffer) return;
      const now = context.currentTime;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setTargetAtTime(0, now, 0.006);
      source.stop(now + 0.035);
    };
  }
  play(cue: Cue, options: Options = {}) {
    return this.begin(cue, options, false);
  }
  startLoop(cue: Cue, options: Options = {}): Stop {
    if (!recipe(cue)[2]) throw new Error(cue + " cannot loop");
    this.stopLoop(cue);
    const stop = this.begin(cue, options, true);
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
