'use client';

import { useCallback, useEffect, useImperativeHandle, useRef, useState, type RefObject } from 'react';
import { useInventory } from '@/components/inventory';
import { GEAR_HOLDER_ATTR, PET_COLORS, PET_NAMES, type PetId } from './gear';
import type { GearControl } from './gear-layer';
import type { CursorOffset } from './chicken-orbs';
import { HelperCrosshairs, activeCursors, type HelperAim } from './helper-crosshairs';
import { PetGunPicker, PetNameTag } from './pet-gun-picker';
import { HELPER_WAKE_HOP, HELPER_WAKE_MS, JEV_NOTE_MS, formatJevWait, petBox, shownPets, readJevReadyAt, writeJevReadyAt, type JevPoint } from './jev-helper';

export interface ShooterPetConfig {
  pet: PetId;
  itemId: string;
  readyKey: string;
  art: { sit: string; shoot: string };
  faces: 1 | -1;
  mouth: JevPoint;
  riseMs: number;
  leaveMs: number;
  shotMs: number;
  shotFlightMs: number;
  shots: number;
  cooldownMs: number;
  shotClass: string;
  resting: (left: string) => string;
  spawn?: { testId: string; label: string; className: string };
}

export interface PetControl {
  wake: () => void;
  busy: () => boolean;
}

interface ShooterPetLayerProps {
  config: ShooterPetConfig;
  controlRef: RefObject<PetControl | null>;
  spawnHere: boolean;
  shotSound?: () => void;
  speak?: () => void;
  targets: () => JevPoint[];
  paused: boolean;
  cursors: () => CursorOffset[];
  click: (at: JevPoint, count: number) => void;
  gearRef: RefObject<GearControl | null>;
}

type PetPhase = 'idle' | 'rising' | 'active' | 'leaving';

const SILENT = () => {};

export function ShooterPetLayer({ config, controlRef, spawnHere, shotSound = SILENT, speak = SILENT, targets, paused, cursors, click, gearRef }: ShooterPetLayerProps) {
  const { pet, itemId } = config;
  const { items, grant } = useInventory();
  const [phase, setPhase] = useState<PetPhase>('idle');
  const [note, setNote] = useState<string | null>(null);
  const [grabbed, setGrabbed] = useState(false);
  const portsRef = useRef({ targets, paused, cursors, click, grant, shotSound, speak, config });
  portsRef.current = { targets, paused, cursors, click, grant, shotSound, speak, config };
  const phaseRef = useRef(phase);
  phaseRef.current = phase;
  const noteTimerRef = useRef(0);
  const bodyRef = useRef<HTMLDivElement>(null);
  const flipRef = useRef(false);
  const aimRef = useRef<HelperAim | null>(null);
  const shotsRef = useRef<(HTMLDivElement | null)[]>([]);
  const owned = items.some((i) => i.id === itemId);
  const ownedRef = useRef(owned);
  ownedRef.current = owned;

  const wake = useCallback(() => {
    if (phaseRef.current !== 'idle') return;
    const { config: c } = portsRef.current;
    const left = readJevReadyAt(c.readyKey) - Date.now();
    if (left > 0) {
      setNote(c.resting(formatJevWait(left)));
      window.clearTimeout(noteTimerRef.current);
      noteTimerRef.current = window.setTimeout(() => setNote(null), JEV_NOTE_MS);
      return;
    }
    portsRef.current.speak();
    setPhase('rising');
  }, []);

  useImperativeHandle(controlRef, () => ({ wake, busy: () => phaseRef.current !== 'idle' }), [wake]);

  useEffect(() => () => window.clearTimeout(noteTimerRef.current), []);

  useEffect(() => {
    if (owned || phase !== 'idle') setGrabbed(false);
  }, [owned, phase]);

  useEffect(() => {
    if (owned && phase === 'idle') setPhase('active');
  }, [owned, phase]);

  useEffect(() => {
    if (phase !== 'rising' && phase !== 'leaving') return;
    const { config: c } = portsRef.current;
    const rising = phase === 'rising';
    const move = ownedRef.current
      ? bodyRef.current?.animate(HELPER_WAKE_HOP, { duration: HELPER_WAKE_MS, easing: 'ease-out' })
      : bodyRef.current?.animate(
          [{ transform: `translateY(${rising ? '105%' : '0'})` }, { transform: `translateY(${rising ? '0' : '105%'})` }],
          { duration: rising ? c.riseMs : c.leaveMs, easing: 'ease-in-out', fill: 'both' }
        );
    if (!move) return;
    move.onfinish = () => {
      if (rising) {
        setPhase('active');
        return;
      }
      const box = bodyRef.current?.getBoundingClientRect();
      portsRef.current.grant(c.itemId, box ? { x: box.left + box.width / 2, y: window.innerHeight - box.height } : undefined);
      setPhase('idle');
    };
    return () => {
      move.onfinish = null;
      move.cancel();
    };
  }, [phase]);

  useEffect(() => {
    if (phase !== 'active') return;
    const c = portsRef.current.config;
    const begin = performance.now();
    let endsAt = Number.POSITIVE_INFINITY;
    let nextShot = begin;
    let slot = 0;
    let raf = 0;
    let last = begin;
    let pick = 0;
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      if (portsRef.current.paused) {
        endsAt += dt;
        nextShot += dt;
        raf = requestAnimationFrame(tick);
        return;
      }
      const list = portsRef.current.targets();
      const at = list[pick % list.length];
      const aimed = activeCursors(portsRef.current.cursors());
      aimRef.current?.(at, aimed, false);
      if (now >= nextShot) {
        const box = bodyRef.current?.getBoundingClientRect();
        const gun = gearRef.current?.heldBy(c.pet);
        nextShot = now + c.shotMs;
        pick += 1;
        portsRef.current.click(at, aimed.length * (gearRef.current?.mult(c.pet) ?? 1));
        const from = box ? { x: box.left + box.width * (flipRef.current ? 1 - c.mouth.x : c.mouth.x), y: box.top + box.height * c.mouth.y } : null;
        if (gun) {
          if (from) gearRef.current?.fire(gun, from, at, false);
        } else {
          portsRef.current.shotSound();
        }
        const el = shotsRef.current[slot];
        slot = (slot + 1) % c.shots;
        if (from && el && !gun) {
          const angle = Math.atan2(at.y - from.y, at.x - from.x);
          el.animate(
            [
              { transform: `translate(${from.x}px, ${from.y}px) rotate(${angle}rad)`, opacity: 1 },
              { transform: `translate(${at.x}px, ${at.y}px) rotate(${angle}rad)`, opacity: 1 },
            ],
            { duration: c.shotFlightMs, easing: 'linear' }
          );
        }
      }
      if (now >= endsAt) {
        writeJevReadyAt(Date.now() + c.cooldownMs, c.readyKey);
        setPhase('leaving');
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, gearRef]);

  const shown = phase !== 'idle' || owned;
  const sleeping = phase === 'idle';
  const box = shown ? petBox(pet, shownPets((p) => (p === pet ? shown : items.some((i) => i.id === p))), window.innerWidth, window.innerHeight) : null;
  const onLeft = box ? box.left + box.w / 2 < window.innerWidth / 2 : false;
  const flipped = config.faces === -1 ? onLeft : !onLeft;
  flipRef.current = flipped;
  const { spawn } = config;

  return (
    <>
      {spawn && spawnHere && !owned && !shown && !grabbed && (
        <button
          type="button"
          data-testid={spawn.testId}
          aria-label={spawn.label}
          onClick={(e) => {
            setGrabbed(true);
            portsRef.current.speak();
            portsRef.current.grant(itemId, { x: e.clientX, y: e.clientY });
          }}
          className={`fixed z-[30] cursor-pointer animate-[chickenBob_1.6s_ease-in-out_infinite] ${spawn.className}`}
        >
          <img src={config.art.sit} alt="" draggable={false} className="h-full w-full object-contain" />
        </button>
      )}
      {note && (
        <div data-testid={`${pet}-note`} className="pointer-events-none fixed bottom-32 right-6 z-[110] rounded-full bg-black/80 px-3 py-1 text-sm font-semibold text-white">
          {note}
        </div>
      )}
      {box && (
        <div data-testid={pet} data-phase={phase} className={`pointer-events-none fixed inset-0 z-[90] overflow-hidden ${paused ? 'invisible' : ''}`}>
          {phase === 'active' && <HelperCrosshairs aimRef={aimRef} tag={PET_NAMES[pet]} color={PET_COLORS[pet]} testId={`${pet}-crosshair`} />}
          {Array.from({ length: config.shots }, (_, i) => (
            <div
              key={i}
              ref={(el) => {
                shotsRef.current[i] = el;
              }}
              data-testid={`${pet}-shot`}
              className={`absolute left-0 top-0 -translate-y-1/2 opacity-0 ${config.shotClass}`}
            />
          ))}
          <div
            ref={bodyRef}
            data-hud
            data-testid={`${pet}-body`}
            {...{ [GEAR_HOLDER_ATTR]: pet }}
            onMouseEnter={() => portsRef.current.speak()}
            onClick={() => (sleeping ? wake() : portsRef.current.speak())}
            style={{ width: box.w, height: box.h, left: box.left, bottom: box.bottom, transform: phase === 'rising' && !owned ? 'translateY(105%)' : undefined }}
            className="pointer-events-auto absolute"
          >
            {sleeping && <span className="absolute -top-6 left-1/2 text-lg font-bold text-white/80 animate-pulse">z z z</span>}
            {owned && (
              <div className="absolute bottom-full left-1/2 mb-1 flex -translate-x-1/2 items-center gap-1.5">
                <PetNameTag pet={pet} />
                <PetGunPicker pet={pet} name={PET_NAMES[pet]} />
              </div>
            )}
            <img src={phase === 'active' ? config.art.shoot : config.art.sit} alt="" draggable={false} className={`h-full w-full object-contain object-bottom ${flipped ? '-scale-x-100' : ''} ${sleeping ? 'brightness-75' : ''}`} />
          </div>
        </div>
      )}
    </>
  );
}
