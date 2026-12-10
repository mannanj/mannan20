export type OctoMoment = 'arrive' | 'reveal';

export const REVEAL_MS = 60_000;
export const REVEAL_BASE_RATE = 0.35;
export const REVEAL_FAR_RATE = 2.4;
export const REVEAL_AT = 0.97;
export const ZOOM_CLOSE = 18;
export const ZOOM_FAR_PULL = 0.18;
const EYE_STAGE = 0.45;
const FOCUS_SKIN = { x: -0.05, y: -0.12 };
const FOCUS_EYE = { x: -0.15, y: 0.2 };
const FOCUS_FULL = { x: 0, y: 0.1 };

export interface RevealState {
  p: number;
  revealed: boolean;
}

export function revealStep(s: RevealState, dt: number, far: number): OctoMoment | null {
  const rate = REVEAL_BASE_RATE + REVEAL_FAR_RATE * far ** 1.5;
  s.p = Math.min(1, s.p + (dt / REVEAL_MS) * rate);
  if (s.revealed || s.p < REVEAL_AT) return null;
  s.revealed = true;
  return 'reveal';
}

function ease(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
}

function lerp(a: { x: number; y: number }, b: { x: number; y: number }, t: number) {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

export function cameraAt(p: number, far: number): { zoom: number; focus: { x: number; y: number } } {
  const e = ease(Math.max(0, Math.min(1, p)));
  const zoom = Math.exp(Math.log(ZOOM_CLOSE) * (1 - e)) * (1 - ZOOM_FAR_PULL * far);
  const focus = p < EYE_STAGE ? lerp(FOCUS_SKIN, FOCUS_EYE, ease(p / EYE_STAGE)) : lerp(FOCUS_EYE, FOCUS_FULL, ease((p - EYE_STAGE) / (1 - EYE_STAGE)));
  return { zoom: Math.max(zoom, 1 - ZOOM_FAR_PULL), focus };
}
