import { describe, expect, test } from 'bun:test';
import { TOY_HONK_CHANCE } from '@/lib/chicken-audio';
import { pickToyKind, TOY_CHANCE, toyChance, toyRate } from './chicken-sound-mix';

describe('rubber toy sound mix', () => {
  test('the real chicken plays; the toy squeeze is a rare surprise', () => {
    expect(toyChance()).toBe(TOY_CHANCE);
    expect(TOY_CHANCE).toBeGreaterThan(0);
    expect(TOY_CHANCE).toBeLessThanOrEqual(0.02);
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
