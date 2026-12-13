import { describe, expect, test } from 'bun:test';
import { MONKEY_PET, TREE_DEFEATS_TO_JOIN, TREE_PET, treeJoins } from './shooter-pets';
import { PETS, PET_COLORS, PET_NAMES } from './gear';
import { PET_WIDTH } from './jev-helper';

describe('tree pet', () => {
  test('joins only from the required defeat count and only once', () => {
    expect(treeJoins(TREE_DEFEATS_TO_JOIN - 1, false)).toBe(false);
    expect(treeJoins(TREE_DEFEATS_TO_JOIN, false)).toBe(true);
    expect(treeJoins(TREE_DEFEATS_TO_JOIN + 3, false)).toBe(true);
    expect(treeJoins(TREE_DEFEATS_TO_JOIN, true)).toBe(false);
  });

  test('every pet has a name, a width and a color no other pet uses', () => {
    for (const pet of PETS) {
      expect(PET_NAMES[pet].length).toBeGreaterThan(0);
      expect(PET_WIDTH[pet]).toBeGreaterThan(0);
    }
    expect(new Set(PETS.map((p) => PET_COLORS[p].toLowerCase())).size).toBe(PETS.length);
  });

  test('shooter pets keep their own item and cooldown keys', () => {
    expect(TREE_PET.itemId).not.toBe(MONKEY_PET.itemId);
    expect(TREE_PET.readyKey).not.toBe(MONKEY_PET.readyKey);
    expect(TREE_PET.pet).toBe('tree');
  });
});
