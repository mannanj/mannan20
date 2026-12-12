'use client';

import { useImperativeHandle, useRef, type RefObject } from 'react';
import { MAX_CURSORS, type CursorOffset } from './chicken-orbs';
import type { JevPoint } from './jev-helper';

export type HelperAim = (at: JevPoint, offsets: CursorOffset[], squeezed: boolean) => void;

const SLOTS = Array.from({ length: MAX_CURSORS }, (_, i) => i);
const SQUEEZED_SCALE = 0.86;
const TAG_TOP_PX = -34;
const TAG_ROW_PX = 22;

export function activeCursors(offsets: CursorOffset[]): CursorOffset[] {
  const shown = offsets.filter((o) => !o.hidden);
  return shown.length > 0 ? shown : [{ dx: 0, dy: 0 }];
}

interface HelperCrosshairsProps {
  aimRef: RefObject<HelperAim | null>;
  tag: string;
  color: string;
  testId: string;
  row?: number;
}

export function HelperCrosshairs({ aimRef, tag, color, testId, row = 0 }: HelperCrosshairsProps) {
  const elsRef = useRef<(HTMLDivElement | null)[]>([]);

  useImperativeHandle(
    aimRef,
    () => (at, offsets, squeezed) => {
      elsRef.current.forEach((el, i) => {
        if (!el) return;
        const offset = offsets[i];
        el.style.display = offset ? 'block' : 'none';
        if (offset) el.style.transform = `translate(${at.x + offset.dx}px, ${at.y + offset.dy}px) scale(${squeezed ? SQUEEZED_SCALE : 1})`;
      });
    },
    []
  );

  return (
    <>
      {SLOTS.map((slot) => (
        <div
          key={slot}
          ref={(el) => {
            elsRef.current[slot] = el;
          }}
          data-testid={slot === 0 ? testId : `${testId}-extra`}
          className="absolute left-0 top-0 hidden h-0 w-0"
        >
          <svg width="56" height="56" viewBox="0 0 56 56" fill="none" aria-hidden="true" className="absolute -left-7 -top-7 opacity-50">
            <circle cx="28" cy="28" r="17" stroke={color} strokeWidth="2.5" />
            <path d="M28 2V20M28 36V54M2 28H20M36 28H54" stroke={color} strokeWidth="2.5" />
            <circle cx="28" cy="28" r="2" fill={color} />
          </svg>
          {slot === 0 && <span data-testid={`${testId}-tag`} style={{ backgroundColor: color, top: TAG_TOP_PX - row * TAG_ROW_PX }} className="absolute left-8 whitespace-nowrap rounded px-1.5 text-xs font-bold leading-5 text-white">{tag}</span>}
        </div>
      ))}
    </>
  );
}
