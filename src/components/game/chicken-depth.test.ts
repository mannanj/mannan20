import { describe, expect, test } from 'bun:test';
import { DEPTH_FAR_SCALE, DEPTH_NEAR_SCALE, DEPTH_REST, depthScale, newDepth, pullNear, stepDepth } from './chicken-depth';

const FRAME = 16;

function run(free: boolean, ms: number, roll: number, s = newDepth()) {
  for (let t = 0; t < ms; t += FRAME) stepDepth(s, t, FRAME, free, () => roll);
  return s;
}

describe('chicken depth', () => {
  test('far is small and near is big', () => {
    expect(depthScale(1)).toBe(DEPTH_FAR_SCALE);
    expect(depthScale(0)).toBe(DEPTH_NEAR_SCALE);
    expect(depthScale(1)).toBeLessThan(depthScale(0));
  });

  test('flying free, the chicken drifts toward a new distance without jumping', () => {
    const s = newDepth();
    let last = s.z;
    let biggestStep = 0;
    for (let t = 0; t < 4000; t += FRAME) {
      const z = stepDepth(s, t, FRAME, true, () => 0.95);
      biggestStep = Math.max(biggestStep, Math.abs(z - last));
      last = z;
    }
    expect(s.z).toBeGreaterThan(0.8);
    expect(biggestStep).toBeLessThan(0.05);
  });

  test('when held, riding or scripted, it eases back to the resting distance', () => {
    const far = run(true, 4000, 0.95);
    run(false, 2000, 0.95, far);
    expect(far.z).toBeCloseTo(DEPTH_REST, 2);
  });
});

describe('magnet pulls the chicken to the front', () => {
  test('depth eases to the nearest plane', () => {
    const s = newDepth();
    for (let i = 0; i < 200; i++) pullNear(s, i * 16, 16);
    expect(s.z).toBeLessThan(0.01);
  });
});
