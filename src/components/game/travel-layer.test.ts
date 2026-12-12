import { describe, expect, test } from 'bun:test';
import { TRAVEL_AHEAD_SCALE, TRAVEL_PASS_SCALE, travelState, travelStyle } from './travel-layer';

describe('travelling between scenes', () => {
  test('each layer is where we are, behind us, or still ahead', () => {
    expect(travelState('forest', 'forest', 'jungle')).toBe('here');
    expect(travelState('jungle', 'forest', 'jungle')).toBe('passed');
    expect(travelState('temple', 'forest', 'jungle')).toBe('ahead');
  });

  test('the land behind rushes past the camera; the land ahead starts small at the horizon', () => {
    expect(TRAVEL_PASS_SCALE).toBeGreaterThan(1);
    expect(TRAVEL_AHEAD_SCALE).toBeLessThan(1);
    expect(travelStyle('passed', 60).transform).toContain(String(TRAVEL_PASS_SCALE));
    expect(travelStyle('ahead', 60).transform).toContain(String(TRAVEL_AHEAD_SCALE));
    expect(travelStyle('here', 60).transform).toBe('scale(1)');
  });

  test('the next land opens out of the horizon on top, never a flat cross-fade', () => {
    const here = travelStyle('here', 60);
    const passed = travelStyle('passed', 60);
    expect(Number(here.zIndex)).toBeGreaterThan(Number(passed.zIndex));
    expect(String(here.maskImage)).toContain('50% 60%');
    expect(here.transition).toContain('opacity 0ms');
  });
});
