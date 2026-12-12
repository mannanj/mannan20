import { describe, expect, test } from 'bun:test';
import { downlevelText, multLabel, nextDownlevel } from './mult-countdown';

describe('multiplier downlevel countdown', () => {
  test('nothing timed means no countdown', () => {
    expect(nextDownlevel(0, 1, [])).toBeNull();
    expect(nextDownlevel(100, 1, [{ factor: 2, until: 50 }])).toBeNull();
  });

  test('counts down to the soonest expiry and names the tier after it', () => {
    const d = nextDownlevel(0, 1, [
      { factor: 2, until: 9000 },
      { factor: 2.5, until: 4000 },
    ]);
    expect(d).toEqual({ now: 5, next: 2, ms: 4000 });
  });

  test('once that one ends, the next downlevel takes over', () => {
    const d = nextDownlevel(5000, 1, [
      { factor: 2, until: 9000 },
      { factor: 2.5, until: 4000 },
    ]);
    expect(d).toEqual({ now: 2, next: 1, ms: 4000 });
  });

  test('the text shows both tiers and whole seconds left', () => {
    const text = downlevelText({ now: 5, next: 2, ms: 3200 });
    expect(text).toContain(multLabel(5));
    expect(text).toContain(multLabel(2));
    expect(text).toContain('4s');
    expect(multLabel(2.5)).toBe('x2.5');
  });
});
