export const Deed = {
  Idle: 0,
  Begin: 1,
  Use: 2,
  Leave: 4,
  Strike: 5,
  Report: 6,
  CutLights: 7,
  StartFire: 8,
  Crawl: 9,
  Abstain: 10,
  Accuse: 11,
  InviteBots: 12,
  Wail: 13,
} as const;

export type DeedCode = (typeof Deed)[keyof typeof Deed];

export interface Intent {
  pushX: number;
  pushY: number;
  deed: DeedCode;
  choice: number;
}
