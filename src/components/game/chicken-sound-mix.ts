import { TOY_HONK_CHANCE, type ToyKind } from '@/lib/chicken-audio';

export const TOY_CHANCE = 0.01;
export const TOY_RATE_JITTER = 0.08;

export function toyChance(): number {
  return TOY_CHANCE;
}

export function pickToyKind(roll: number): ToyKind {
  return roll < TOY_HONK_CHANCE ? 'honk' : 'squeak';
}

export function toyRate(pitch: number, roll: number): number {
  return pitch * (1 - TOY_RATE_JITTER / 2 + roll * TOY_RATE_JITTER);
}
