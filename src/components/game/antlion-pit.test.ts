import { describe, expect, test } from 'bun:test';
import { AVALANCHE_DROP, FAST_GRAB_MS, FAST_SLIDE_MS, GRAB_MS, HIT_GAIN, SLIDE_MS, START_PROGRESS, STRUGGLE_MS, createPitTrap, startTrap, stepTrap, trapHit, type PitTick } from './antlion-pit';

const never = () => 1;

function run(t: ReturnType<typeof createPitTrap>, from: number, to: number, every = 16) {
  const ticks: PitTick[] = [];
  for (let ts = from; ts <= to; ts += every) ticks.push(stepTrap(t, ts, never));
  return ticks;
}

describe('antlion pit', () => {
  test('the chicken slides in, then holds on the slope', () => {
    const t = createPitTrap();
    startTrap(t, 0, { x: 600, y: 300 }, { x: 500, y: 700 }, false);
    const ticks = run(t, 0, SLIDE_MS + 50);
    expect(ticks.every((k) => k.hold !== null)).toBe(true);
    expect(t.phase).toBe('struggle');
    expect(t.progress).toBe(START_PROGRESS);
  });

  test('enough clicks climb out before the avalanches win', () => {
    const t = createPitTrap();
    startTrap(t, 0, { x: 600, y: 300 }, { x: 500, y: 700 }, false);
    run(t, 0, SLIDE_MS + 20);
    let escaped = false;
    for (let ts = SLIDE_MS + 40; ts < SLIDE_MS + STRUGGLE_MS && !escaped; ts += 120) {
      trapHit(t);
      escaped = stepTrap(t, ts, never).escaped;
    }
    expect(escaped).toBe(true);
  });

  test('avalanches push the chicken back down', () => {
    const t = createPitTrap();
    startTrap(t, 0, { x: 600, y: 300 }, { x: 500, y: 700 }, false);
    run(t, 0, SLIDE_MS + 20);
    for (let i = 0; i < 6; i++) trapHit(t);
    const before = t.progress;
    const ticks = run(t, SLIDE_MS + 40, SLIDE_MS + 4000);
    expect(ticks.some((k) => k.avalanche)).toBe(true);
    expect(t.progress).toBeCloseTo(before - AVALANCHE_DROP);
    expect(HIT_GAIN).toBeLessThan(AVALANCHE_DROP);
  });

  test('doing nothing gets the chicken taken', () => {
    const t = createPitTrap();
    startTrap(t, 0, { x: 600, y: 300 }, { x: 500, y: 700 }, false);
    const ticks = run(t, 0, SLIDE_MS + STRUGGLE_MS + GRAB_MS + 200);
    expect(ticks.filter((k) => k.taken)).toHaveLength(1);
    expect(t.phase).toBe('gone');
  });

  test('the fast fall takes the chicken straight under', () => {
    const t = createPitTrap();
    startTrap(t, 0, { x: 600, y: 300 }, { x: 500, y: 700 }, true);
    const ticks = run(t, 0, FAST_SLIDE_MS + FAST_GRAB_MS + 50);
    trapHit(t);
    expect(ticks.filter((k) => k.taken)).toHaveLength(1);
    expect(ticks.some((k) => k.escaped)).toBe(false);
  });
});
