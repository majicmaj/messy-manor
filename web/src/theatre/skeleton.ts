import type { Pose, Stage } from "./stage.ts";

const BONE = 0xfff8e8;
const RIM = 0xffffff;
const HOLLOW = 0x1a0c1c;
const WHISKER = 0x5a3218;
const DUNG = 0x7a4a24;
const INK = 0.045;

type Bone = (x: number, y: number, width: number, height: number, color?: number, turn?: number) => void;

export function paintSkeleton(stage: Stage, pose: Pose): void {
  for (const rim of [0.16, 0]) {
    assemble((x, y, width, height, color = BONE, turn = 0) => {
      const [across, high] = [width + rim, height + rim];
      const shape = { x, y, width: across, height: high, turn, round: Math.min(across, high) / 2 };
      stage.attach({ ...shape, color: rim > 0 ? RIM : color, ink: rim > 0 ? 0 : INK }, pose);
    });
  }
}

function assemble(part: Bone): void {
  for (const side of [-1, 1]) {
    part(side * 0.13, 0.52, 0.1, 0.24);
    part(side * 0.17, 0.62, 0.2, 0.09);
    part(side * 0.36, 0.33, 0.32, 0.09, BONE, side * 0.6);
  }
  part(0, 0.32, 0.1, 0.4);
  for (const [y, width] of [
    [0.24, 0.42],
    [0.34, 0.36],
    [0.44, 0.26],
  ] as const) {
    part(0, y, width, 0.08);
  }
  part(0, 0.02, 0.44, 0.3);
  part(0, -0.24, 0.74, 0.62);
  for (const side of [-1, 1]) {
    part(side * 0.17, -0.22, 0.2, 0.24, HOLLOW);
    part(side * 0.08, 0.11, 0.09, 0.1, 0xffffff);
    part(side * 0.2, 0.01, 0.42, 0.17, WHISKER, side * 0.22);
    part(side * 0.42, -0.04, 0.16, 0.16, WHISKER);
  }
}

export function paintDung(stage: Stage, x: number, y: number, size: number): void {
  for (const [lift, width] of [
    [0, 1.5],
    [0.32, 1.1],
    [0.62, 0.65],
  ] as const) {
    const [across, high] = [width * size, 0.48 * size];
    stage.shape({ x, y: y - lift * size, width: across, height: high, color: DUNG, round: high / 2, ink: 0.09 });
  }
}
