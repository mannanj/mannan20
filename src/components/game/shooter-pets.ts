import type { ShooterPetConfig } from './shooter-pet-layer';
import {
  MONKEY_ART,
  MONKEY_COOLDOWN_MS,
  MONKEY_COPY,
  MONKEY_DARTS,
  MONKEY_DART_MS,
  MONKEY_ITEM_ID,
  MONKEY_LEAVE_MS,
  MONKEY_READY_KEY,
  MONKEY_RISE_MS,
  MONKEY_SHOT_MS,
} from './jev-helper';

export const TREE_PET_ITEM_ID = 'tree';
export const TREE_PET_READY_KEY = 'chicken-tree-ready-at';
export const TREE_DEFEATS_KEY = 'chicken-tree-defeats';
export const TREE_DEFEATS_TO_JOIN = 2;
export const TREE_PET_SHOT_MS = 1300;
export const TREE_PET_ACORN_MS = 260;
export const TREE_PET_ACORNS = 4;
export const TREE_PET_RISE_MS = 1800;
export const TREE_PET_LEAVE_MS = 1100;
export const TREE_PET_COOLDOWN_MS = 20_000;
export const TREE_PET_ART = { sit: '/game/creatures/tree-walk.webp', shoot: '/game/creatures/tree-grab.webp' };

export const MONKEY_PET: ShooterPetConfig = {
  pet: 'monkey',
  itemId: MONKEY_ITEM_ID,
  readyKey: MONKEY_READY_KEY,
  art: MONKEY_ART,
  faces: -1,
  mouth: { x: 0.12, y: 0.3 },
  riseMs: MONKEY_RISE_MS,
  leaveMs: MONKEY_LEAVE_MS,
  shotMs: MONKEY_SHOT_MS,
  shotFlightMs: MONKEY_DART_MS,
  shots: MONKEY_DARTS,
  cooldownMs: MONKEY_COOLDOWN_MS,
  shotClass: 'h-[6px] w-[38px] rounded-full bg-[linear-gradient(90deg,#d9c08a,#ff3b3b)] shadow-[0_0_6px_rgba(255,59,59,0.6)]',
  resting: MONKEY_COPY.resting,
  spawn: { testId: 'jungle-monkey', label: MONKEY_COPY.grab, className: 'bottom-[96px] right-[14%] h-[120px] w-[120px]' },
};

export const TREE_PET: ShooterPetConfig = {
  pet: 'tree',
  itemId: TREE_PET_ITEM_ID,
  readyKey: TREE_PET_READY_KEY,
  art: TREE_PET_ART,
  faces: 1,
  mouth: { x: 0.85, y: 0.45 },
  riseMs: TREE_PET_RISE_MS,
  leaveMs: TREE_PET_LEAVE_MS,
  shotMs: TREE_PET_SHOT_MS,
  shotFlightMs: TREE_PET_ACORN_MS,
  shots: TREE_PET_ACORNS,
  cooldownMs: TREE_PET_COOLDOWN_MS,
  shotClass: 'h-[12px] w-[16px] rounded-[50%_50%_45%_45%] bg-[radial-gradient(circle_at_35%_35%,#c9a36a,#6b4423)] shadow-[0_0_4px_rgba(60,40,10,0.6)]',
  resting: (left) => `Tree back in ${left}`,
};

export function treeJoins(defeats: number, owned: boolean): boolean {
  return !owned && defeats >= TREE_DEFEATS_TO_JOIN;
}

export function readTreeDefeats(): number {
  try {
    return Math.max(0, Math.floor(Number(localStorage.getItem(TREE_DEFEATS_KEY)) || 0));
  } catch {
    return 0;
  }
}

export function recordTreeDefeat(): number {
  const next = readTreeDefeats() + 1;
  try {
    localStorage.setItem(TREE_DEFEATS_KEY, String(next));
  } catch {}
  return next;
}
