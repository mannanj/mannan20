import { describe, expect, test } from 'bun:test';
import {
  breakCombo,
  comboAlive,
  comboSpeedFactor,
  comboWindowMs,
  COMBO_TIERS,
  COMBO_WINDOW_MIN_MS,
  CRIT_MAX_CHANCE,
  critChance,
  newCombo,
  registerHit,
  tierFor,
} from './chicken-combo';

const NO_CRIT = 0.99;

function chain(n: number, gapMs = 100) {
  const s = newCombo();
  let last = registerHit(s, 1000, NO_CRIT);
  for (let i = 1; i < n; i++) last = registerHit(s, 1000 + i * gapMs, NO_CRIT);
  return { s, last };
}

describe('chicken combo', () => {
  test('quick hits build the count and the multiplier climbs through every tier', () => {
    const top = COMBO_TIERS[COMBO_TIERS.length - 1];
    const { last } = chain(top.at);
    expect(last.count).toBe(top.at);
    expect(last.mult).toBe(top.mult);
    expect(last.tierUp).toEqual(top);
  });

  test('a tier-up is reported only on the hit that crosses it', () => {
    const second = COMBO_TIERS[1];
    const { s, last } = chain(second.at);
    expect(last.tierUp).toEqual(second);
    expect(registerHit(s, 1000 + second.at * 100, NO_CRIT).tierUp).toBeNull();
  });

  test('a hit after the window lapses starts over at one', () => {
    const { s } = chain(12);
    const late = s.lastAt + comboWindowMs(s.count) + 1;
    const hit = registerHit(s, late, NO_CRIT);
    expect(hit.count).toBe(1);
    expect(hit.mult).toBe(1);
  });

  test('breaking returns the lost count and keeps the best', () => {
    const { s } = chain(30);
    expect(breakCombo(s)).toBe(30);
    expect(s.count).toBe(0);
    expect(s.best).toBe(30);
    expect(comboAlive(s, s.lastAt)).toBe(false);
  });

  test('the window tightens as the combo grows but never below the floor', () => {
    expect(comboWindowMs(50)).toBeLessThan(comboWindowMs(5));
    expect(comboWindowMs(100_000)).toBe(COMBO_WINDOW_MIN_MS);
  });

  test('crit chance rises with the combo and is capped', () => {
    expect(critChance(40)).toBeGreaterThan(critChance(0));
    expect(critChance(100_000)).toBe(CRIT_MAX_CHANCE);
    expect(registerHit(newCombo(), 0, 0).crit).toBe(true);
  });

  test('tierFor picks the highest tier reached', () => {
    expect(tierFor(0).mult).toBe(1);
    expect(tierFor(COMBO_TIERS[2].at + 1).mult).toBe(COMBO_TIERS[2].mult);
  });

  test('the chicken speeds up while a multiplied combo is alive and calms when it ends', () => {
    const { s } = chain(COMBO_TIERS[2].at);
    expect(comboSpeedFactor(s, s.lastAt)).toBeGreaterThan(1);
    expect(comboSpeedFactor(s, s.lastAt + comboWindowMs(s.count) + 1)).toBe(1);
    expect(comboSpeedFactor(newCombo(), 0)).toBe(1);
  });
});
