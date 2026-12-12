import { describe, expect, test } from 'bun:test';
import { projectRush, rushIntensity } from './travel-rush';

describe('nature rushing past while travelling', () => {
  test('the rush builds, holds, and settles', () => {
    expect(rushIntensity(0)).toBe(0);
    expect(rushIntensity(0.5)).toBe(1);
    expect(rushIntensity(1)).toBe(0);
    expect(rushIntensity(0.05)).toBeLessThan(1);
  });

  test('things start at the horizon and spread outward and grow as they come close', () => {
    const far = projectRush({ side: 1, lane: 2, z: 1 }, 1000, 500, 800);
    const near = projectRush({ side: 1, lane: 2, z: 0.2 }, 1000, 500, 800);
    expect(near.x).toBeGreaterThan(far.x);
    expect(near.y).toBeGreaterThan(far.y);
    expect(near.s).toBeGreaterThan(far.s);
    expect(far.y).toBeGreaterThanOrEqual(500);
  });
});
