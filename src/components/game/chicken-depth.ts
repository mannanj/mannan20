export const DEPTH_NEAR_SCALE = 1.15;
export const DEPTH_FAR_SCALE = 0.55;
export const DEPTH_REST = 0.3;
export const DEPTH_HOLD_MIN_MS = 2500;
export const DEPTH_HOLD_SPREAD_MS = 3500;
export const DEPTH_EASE_PER_MS = 0.0011;
export const DEPTH_RETURN_PER_MS = 0.004;

export interface DepthState {
  z: number;
  target: number;
  nextAt: number;
}

export function newDepth(): DepthState {
  return { z: DEPTH_REST, target: DEPTH_REST, nextAt: 0 };
}

export function stepDepth(s: DepthState, ts: number, dt: number, free: boolean, rng: () => number): number {
  if (!free) {
    s.target = DEPTH_REST;
    s.nextAt = ts + DEPTH_HOLD_MIN_MS;
    s.z += (s.target - s.z) * Math.min(1, dt * DEPTH_RETURN_PER_MS);
    return s.z;
  }
  if (ts >= s.nextAt) {
    s.target = rng();
    s.nextAt = ts + DEPTH_HOLD_MIN_MS + rng() * DEPTH_HOLD_SPREAD_MS;
  }
  s.z += (s.target - s.z) * Math.min(1, dt * DEPTH_EASE_PER_MS);
  return s.z;
}

export function pullNear(s: DepthState, ts: number, dt: number): number {
  s.target = 0;
  s.nextAt = ts + DEPTH_HOLD_MIN_MS;
  s.z += (0 - s.z) * Math.min(1, dt * DEPTH_RETURN_PER_MS);
  return s.z;
}

export function depthScale(z: number): number {
  return DEPTH_NEAR_SCALE + (DEPTH_FAR_SCALE - DEPTH_NEAR_SCALE) * z;
}

export function restScale(): number {
  return depthScale(DEPTH_REST);
}

