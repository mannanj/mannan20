import { describe, expect, test } from 'bun:test';
import { REVEAL_MS, ZOOM_CLOSE, cameraAt, revealStep } from './octopus-reveal';

describe('octopus reveal', () => {
  test('starts pressed against the skin and ends with the whole octopus in view', () => {
    expect(cameraAt(0, 0).zoom).toBeCloseTo(ZOOM_CLOSE);
    expect(cameraAt(1, 0).zoom).toBeCloseTo(1);
    expect(cameraAt(0.5, 0).zoom).toBeLessThan(cameraAt(0.2, 0).zoom);
  });

  test('flying far away pulls the camera back sooner', () => {
    const near = { p: 0, revealed: false };
    const far = { p: 0, revealed: false };
    for (let i = 0; i < 100; i++) {
      revealStep(near, 100, 0);
      revealStep(far, 100, 1);
    }
    expect(far.p).toBeGreaterThan(near.p * 3);
    expect(cameraAt(0.5, 1).zoom).toBeLessThan(cameraAt(0.5, 0).zoom);
  });

  test('announces the reveal once', () => {
    const s = { p: 0, revealed: false };
    const moments: string[] = [];
    for (let t = 0; t < REVEAL_MS * 2; t += 50) {
      const m = revealStep(s, 50, 1);
      if (m) moments.push(m);
    }
    expect(moments).toEqual(['reveal']);
  });
});
