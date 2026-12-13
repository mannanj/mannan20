import { describe, expect, test } from 'bun:test';
import {
  CREATURE_SPECS,
  STATUE_FREEZE_MS,
  STRONGMAN_EYE_CLOSED_MS,
  STRONGMAN_EYE_IDS,
  STRONGMAN_EYE_OPEN_MS,
  createCreatureState,
  creatureFrozen,
  eyeOpen,
  freezeCreature,
  tapCreatureTarget,
  targetActive,
  type CreaturePhase,
} from './creature-event';
import { ENDLESS_ERAS } from './endless-eras';
import { GAME_TUNING } from './game-tuning';

function at(kind: 'statue' | 'strongman', phase: CreaturePhase, ts: number) {
  const s = createCreatureState();
  s.kind = kind;
  s.phase = phase;
  s.phaseAt = 0;
  s.lastTs = ts;
  return s;
}

describe('strongman elbow eyes', () => {
  const spec = CREATURE_SPECS.strongman;
  const period = STRONGMAN_EYE_OPEN_MS + STRONGMAN_EYE_CLOSED_MS;
  const [left, right] = STRONGMAN_EYE_IDS;

  test('each eye opens and closes on its own rhythm, half a cycle apart', () => {
    const s = at('strongman', 'hold', 0);
    expect(eyeOpen(spec, s, left)).toBe(true);
    s.lastTs = STRONGMAN_EYE_OPEN_MS + 1;
    expect(eyeOpen(spec, s, left)).toBe(false);
    s.lastTs = period;
    expect(eyeOpen(spec, s, left)).toBe(true);
    const offsets = [0, period / 4, period / 2, (3 * period) / 4].map((t) => {
      s.lastTs = t;
      return [eyeOpen(spec, s, left), eyeOpen(spec, s, right)];
    });
    expect(offsets.some(([l, r]) => l !== r)).toBe(true);
  });

  test('a closed eye cannot be poked; an open one counts and makes him flinch', () => {
    const s = at('strongman', 'hold', STRONGMAN_EYE_OPEN_MS + 1);
    expect(targetActive(spec, s, left)).toBe(false);
    expect(tapCreatureTarget(s, left)).toBeNull();
    s.lastTs = period + 10;
    expect(targetActive(spec, s, left)).toBe(true);
    expect(tapCreatureTarget(s, left)).not.toBeNull();
    expect(s.targetHits[left]).toBe(1);
    expect(s.flinchAt).toBe(period + 10);
  });
});

describe('horned statue', () => {
  test('a squeeze freezes it while it approaches, never while it holds the chicken', () => {
    const s = at('statue', 'act', 1000);
    expect(freezeCreature(s, 1000)).toBe(true);
    expect(creatureFrozen(s)).toBe(true);
    s.lastTs = 1000 + STATUE_FREEZE_MS + 1;
    expect(creatureFrozen(s)).toBe(false);
    const held = at('statue', 'hold', 1000);
    expect(freezeCreature(held, 1000)).toBe(false);
    expect(creatureFrozen(held)).toBe(false);
  });

  test('creatures without the freeze rule ignore squeezes', () => {
    expect(freezeCreature(at('strongman', 'act', 0), 0)).toBe(false);
  });
});

describe('boss placement', () => {
  test('the jungle has the strongman and the temple ruins have the statue, in v2 and v3', () => {
    const kinds = (id: string) => (GAME_TUNING.eraCreatures[id] ?? ENDLESS_ERAS.find((e) => e.id === id)?.creatures ?? []).map((c) => c.kind);
    expect(kinds('jungle')).toContain('strongman');
    expect(kinds('myth-1')).toContain('statue');
    expect(ENDLESS_ERAS.find((e) => e.id === 'myth-1')?.creatures.map((c) => c.kind)).toContain('statue');
  });
});
