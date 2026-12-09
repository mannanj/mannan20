import { describe, expect, test } from 'bun:test';
import { TOY_HONK_CHANCE } from '@/lib/chicken-audio';
import { pickToyKind, TOY_CHANCE_BASE, TOY_EARLY_SCORE, toyChance, toyRate } from './chicken-sound-mix';

const LATE = { score: TOY_EARLY_SCORE * 10, stage: 'none', comboMult: 1, frenzy: false };

describe('rubber toy sound mix', () => {
  test('the toy dominates the early game', () => {
    expect(toyChance({ ...LATE, score: 0 })).toBeGreaterThan(0.5);
  });

  test('frenzy, multiplied combos and the moon bring the toy back above the base mix', () => {
    expect(toyChance({ ...LATE, frenzy: true })).toBeGreaterThan(TOY_CHANCE_BASE);
    expect(toyChance({ ...LATE, comboMult: 2 })).toBeGreaterThan(TOY_CHANCE_BASE);
    expect(toyChance({ ...LATE, stage: 'moon' })).toBeGreaterThan(TOY_CHANCE_BASE);
  });

  test('outside those periods the real chicken leads but the toy still shows up', () => {
    expect(toyChance(LATE)).toBe(TOY_CHANCE_BASE);
    expect(TOY_CHANCE_BASE).toBeGreaterThan(0);
    expect(TOY_CHANCE_BASE).toBeLessThan(0.5);
  });

  test('honks are rarer than squeaks', () => {
    expect(pickToyKind(TOY_HONK_CHANCE - 0.01)).toBe('honk');
    expect(pickToyKind(TOY_HONK_CHANCE + 0.01)).toBe('squeak');
    expect(TOY_HONK_CHANCE).toBeLessThan(0.5);
  });

  test('the toy keeps its natural pitch, give or take a small jitter', () => {
    expect(toyRate(1, 0.5)).toBeCloseTo(1);
    expect(Math.abs(toyRate(1, 0) - 1)).toBeLessThan(0.1);
    expect(toyRate(1.3, 0.5)).toBeCloseTo(1.3);
  });
});
