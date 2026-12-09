export interface ComboTier {
  at: number;
  mult: number;
  label: string;
}

export const COMBO_TIERS: ComboTier[] = [
  { at: 0, mult: 1, label: '' },
  { at: 10, mult: 2, label: 'combo x2' },
  { at: 25, mult: 3, label: 'on fire x3' },
  { at: 50, mult: 4, label: 'unstoppable x4' },
  { at: 100, mult: 5, label: 'chicken whisperer x5' },
];

export const COMBO_SHOW_AT = 3;
export const COMBO_WINDOW_MAX_MS = 1300;
export const COMBO_WINDOW_MIN_MS = 520;
export const COMBO_WINDOW_SHRINK_MS = 7;
export const COMBO_LOST_SHOW_AT = 8;
export const CRIT_BASE_CHANCE = 0.05;
export const CRIT_PER_COMBO = 0.001;
export const CRIT_MAX_CHANCE = 0.15;
export const CRIT_FACTOR = 5;
export const COMBO_PITCH_PER_HIT = 0.012;
export const COMBO_PITCH_MAX_HITS = 40;
export const COMBO_BEST_KEY = 'chicken-best-combo';
export const COMBO_SPEED_PER_MULT = 0.15;

export interface ComboState {
  count: number;
  lastAt: number;
  best: number;
}

export interface ComboHit {
  count: number;
  mult: number;
  tierUp: ComboTier | null;
  crit: boolean;
  newBest: boolean;
  windowMs: number;
}

export function newCombo(best = 0): ComboState {
  return { count: 0, lastAt: 0, best };
}

export function comboWindowMs(count: number): number {
  return Math.max(COMBO_WINDOW_MIN_MS, COMBO_WINDOW_MAX_MS - count * COMBO_WINDOW_SHRINK_MS);
}

export function tierFor(count: number): ComboTier {
  let tier = COMBO_TIERS[0];
  for (const t of COMBO_TIERS) if (count >= t.at) tier = t;
  return tier;
}

export function comboAlive(state: ComboState, now: number): boolean {
  return state.count > 0 && now - state.lastAt <= comboWindowMs(state.count);
}

export function critChance(count: number): number {
  return Math.min(CRIT_MAX_CHANCE, CRIT_BASE_CHANCE + count * CRIT_PER_COMBO);
}

export function registerHit(state: ComboState, now: number, roll: number): ComboHit {
  const before = comboAlive(state, now) ? state.count : 0;
  const count = before + 1;
  const prevTier = tierFor(before);
  const tier = tierFor(count);
  state.count = count;
  state.lastAt = now;
  const newBest = count > state.best;
  if (newBest) state.best = count;
  return {
    count,
    mult: tier.mult,
    tierUp: tier.at > prevTier.at ? tier : null,
    crit: roll < critChance(count),
    newBest,
    windowMs: comboWindowMs(count),
  };
}

export function breakCombo(state: ComboState): number {
  const lost = state.count;
  state.count = 0;
  state.lastAt = 0;
  return lost;
}

export function comboPitch(count: number): number {
  return 1 + Math.min(count, COMBO_PITCH_MAX_HITS) * COMBO_PITCH_PER_HIT;
}

export function comboSpeedFactor(state: ComboState, now: number): number {
  if (!comboAlive(state, now)) return 1;
  return 1 + (tierFor(state.count).mult - 1) * COMBO_SPEED_PER_MULT;
}
