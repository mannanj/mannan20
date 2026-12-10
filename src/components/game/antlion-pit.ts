export type PitPhase = 'idle' | 'slide' | 'struggle' | 'escape' | 'grab' | 'gone';

export interface Point {
  x: number;
  y: number;
}

export interface PitTrap {
  phase: PitPhase;
  at: number;
  from: Point;
  pit: Point;
  rim: number;
  side: 1 | -1;
  fast: boolean;
  progress: number;
  nextAvalanche: number;
  avalancheAt: number;
  snapAt: number;
}

export interface PitTick {
  hold: Point | null;
  avalanche: boolean;
  escaped: boolean;
  taken: boolean;
}

export const PIT_RIM_PX = 170;
export const PIT_DEPTH_PX = 120;
export const SLIDE_MS = 1600;
export const FAST_SLIDE_MS = 450;
export const STRUGGLE_MS = 14_000;
export const START_PROGRESS = 0.3;
export const HIT_GAIN = 0.05;
export const AVALANCHE_EVERY_MS = 2200;
export const AVALANCHE_SPREAD_MS = 900;
export const AVALANCHE_DROP = 0.14;
export const GRAB_MS = 1100;
export const FAST_GRAB_MS = 650;
export const ESCAPE_MS = 450;
export const BURY_PX = 70;
export const FIRST_FALL_AT_MS = 24_000;
export const SECOND_FALL_AT_MS = 62_000;
export const SECOND_FALL_CHANCE = 0.6;
const SLIDE_TURNS = 1.25;
const STRUGGLE_JITTER_PX = 5;

export const PIT_COPY = { climb: 'Squeeze to climb out!' };

export function createPitTrap(): PitTrap {
  return { phase: 'idle', at: 0, from: { x: 0, y: 0 }, pit: { x: 0, y: 0 }, rim: PIT_RIM_PX, side: 1, fast: false, progress: 0, nextAvalanche: 0, avalancheAt: -Infinity, snapAt: 0 };
}

export function startTrap(t: PitTrap, ts: number, from: Point, pit: Point, fast: boolean): void {
  t.phase = 'slide';
  t.at = ts;
  t.from = { ...from };
  t.pit = { ...pit };
  t.side = from.x >= pit.x ? 1 : -1;
  t.fast = fast;
  t.progress = START_PROGRESS;
  t.nextAvalanche = Infinity;
  t.avalancheAt = -Infinity;
}

export function slopePoint(t: PitTrap, progress: number): Point {
  const k = Math.max(0, Math.min(1, progress));
  return { x: t.pit.x + t.side * t.rim * 0.85 * k, y: t.pit.y - PIT_DEPTH_PX * k };
}

export function trapActive(t: PitTrap): boolean {
  return t.phase !== 'idle' && t.phase !== 'gone';
}

export function trapHit(t: PitTrap): void {
  if (t.phase !== 'struggle') return;
  t.progress = Math.min(1, t.progress + HIT_GAIN);
}

function ease(k: number): number {
  return k * k * (3 - 2 * k);
}

export function stepTrap(t: PitTrap, ts: number, rng: () => number): PitTick {
  const tick: PitTick = { hold: null, avalanche: false, escaped: false, taken: false };
  const since = ts - t.at;
  if (t.phase === 'slide') {
    const dur = t.fast ? FAST_SLIDE_MS : SLIDE_MS;
    const k = ease(Math.min(1, since / dur));
    const end = t.fast ? t.pit : slopePoint(t, t.progress);
    const a = k * Math.PI * 2 * SLIDE_TURNS;
    const swirl = (1 - k) * t.rim * 0.35;
    tick.hold = { x: t.from.x + (end.x - t.from.x) * k + Math.cos(a) * swirl * k, y: t.from.y + (end.y - t.from.y) * k + Math.sin(a) * swirl * 0.3 * k };
    if (since >= dur) {
      t.at = ts;
      if (t.fast) {
        t.phase = 'grab';
      } else {
        t.phase = 'struggle';
        t.nextAvalanche = ts + AVALANCHE_EVERY_MS + rng() * AVALANCHE_SPREAD_MS;
      }
    }
    return tick;
  }
  if (t.phase === 'struggle') {
    if (ts >= t.nextAvalanche) {
      t.progress = Math.max(0, t.progress - AVALANCHE_DROP);
      t.avalancheAt = ts;
      t.nextAvalanche = ts + AVALANCHE_EVERY_MS + rng() * AVALANCHE_SPREAD_MS;
      tick.avalanche = true;
    }
    const at = slopePoint(t, t.progress);
    tick.hold = { x: at.x + Math.sin(ts / 70) * STRUGGLE_JITTER_PX, y: at.y };
    if (t.progress >= 1) {
      t.phase = 'escape';
      t.at = ts;
      tick.escaped = true;
      tick.hold = null;
    } else if (since >= STRUGGLE_MS || t.progress <= 0) {
      t.phase = 'grab';
      t.at = ts;
    }
    return tick;
  }
  if (t.phase === 'grab') {
    const dur = t.fast ? FAST_GRAB_MS : GRAB_MS;
    const start = t.fast ? t.pit : slopePoint(t, t.progress);
    const k = ease(Math.min(1, since / dur));
    tick.hold = { x: start.x + (t.pit.x - start.x) * k, y: start.y + (t.pit.y + BURY_PX - start.y) * k };
    if (since >= dur) {
      t.phase = 'gone';
      t.at = ts;
      tick.taken = true;
    }
    return tick;
  }
  if (t.phase === 'escape' && since >= ESCAPE_MS) t.phase = 'idle';
  return tick;
}
