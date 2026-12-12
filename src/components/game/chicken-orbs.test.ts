import { describe, expect, test } from 'bun:test';
import { CURSOR_HIT_PAD, cursorBuffLeft, cursorGrow, grownHitPad } from './chicken-orbs';

describe('cursor power-ups grow one cursor', () => {
  test('x3 grows it, x5 more, both the most', () => {
    expect(cursorGrow(false, false)).toBe(1);
    expect(cursorGrow(false, true)).toBeGreaterThan(1);
    expect(cursorGrow(true, false)).toBeGreaterThan(cursorGrow(false, true));
    expect(cursorGrow(true, true)).toBeGreaterThan(cursorGrow(true, false));
  });

  test('a bigger cursor reaches farther', () => {
    expect(grownHitPad(1)).toBe(CURSOR_HIT_PAD);
    expect(grownHitPad(2)).toBeGreaterThan(CURSOR_HIT_PAD);
  });

  test('the countdown runs to the first buff that ends', () => {
    expect(cursorBuffLeft(0, 0, 0)).toBe(0);
    expect(cursorBuffLeft(1000, 5000, 3000)).toBe(2000);
    expect(cursorBuffLeft(4000, 5000, 3000)).toBe(1000);
  });
});
