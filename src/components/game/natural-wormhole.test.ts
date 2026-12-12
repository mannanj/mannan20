import { describe, expect, test } from 'bun:test';
import { grainRadius, VORTEX_PEAK, vortexStrength } from './natural-wormhole';

describe('a natural wormhole is a whirlwind, not a flash', () => {
  test('it winds up, peaks, and unwinds back to nothing', () => {
    expect(vortexStrength(0)).toBe(0);
    expect(vortexStrength(VORTEX_PEAK)).toBeCloseTo(1);
    expect(vortexStrength(1)).toBe(0);
    expect(vortexStrength(VORTEX_PEAK / 2)).toBeGreaterThan(0);
    expect(vortexStrength(VORTEX_PEAK / 2)).toBeLessThan(1);
  });

  test('debris is pulled inward as it strengthens but never collapses to a flat fill', () => {
    expect(grainRadius(1, 1, 1000)).toBeLessThan(grainRadius(1, 0, 1000));
    expect(grainRadius(0, 1, 1000)).toBeGreaterThan(0);
  });
});
