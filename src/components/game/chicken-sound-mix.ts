import { TOY_HONK_CHANCE, type ToyKind } from '@/lib/chicken-audio';

export const TOY_EARLY_SCORE = 400;
export const TOY_CHANCE_EARLY = 0.8;
export const TOY_CHANCE_FRENZY = 0.7;
export const TOY_CHANCE_COMBO = 0.65;
export const TOY_CHANCE_MOON = 0.6;
export const TOY_CHANCE_BASE = 0.3;
export const TOY_RATE_JITTER = 0.08;
const TOY_STAGES = new Set(['moon']);

export interface ToyMixContext {
  score: number;
  stage: string;
  comboMult: number;
  frenzy: boolean;
}

export function toyChance(ctx: ToyMixContext): number {
  if (ctx.score < TOY_EARLY_SCORE) return TOY_CHANCE_EARLY;
  if (ctx.frenzy) return TOY_CHANCE_FRENZY;
  if (ctx.comboMult >= 2) return TOY_CHANCE_COMBO;
  if (TOY_STAGES.has(ctx.stage)) return TOY_CHANCE_MOON;
  return TOY_CHANCE_BASE;
}

export function pickToyKind(roll: number): ToyKind {
  return roll < TOY_HONK_CHANCE ? 'honk' : 'squeak';
}

export function toyRate(pitch: number, roll: number): number {
  return pitch * (1 - TOY_RATE_JITTER / 2 + roll * TOY_RATE_JITTER);
}
