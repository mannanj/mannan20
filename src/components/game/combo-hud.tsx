'use client';

import { useEffect, useRef, type RefObject } from 'react';
import { COMBO_LOST_SHOW_AT, COMBO_SHOW_AT, type ComboHit } from './chicken-combo';

export type PopKind = 'hit' | 'boost' | 'crit' | 'miss';

export interface ComboHudHandle {
  hit(h: ComboHit, best: number): void;
  lose(lost: number): void;
  pop(x: number, y: number, text: string, kind: PopKind): void;
}

interface ComboHudProps {
  handleRef: RefObject<ComboHudHandle | null>;
  layerClass: string;
}

const POP_CLASS: Record<PopKind, string> = {
  hit: 'text-2xl text-white',
  boost: 'text-3xl text-[#FFD34D]',
  crit: 'text-5xl text-[#FF6A2B] [-webkit-text-stroke:1.5px_#3a1200]',
  miss: 'text-lg text-white/55',
};
const POP_JITTER_PX = 18;
const MAX_POPS = 40;
const POP_TOP_PX = 140;
const POP_EDGE_PX = 70;
const LOST_MS = 900;
const CALLOUT_MS = 1100;

function restartAnimation(el: HTMLElement, name: string) {
  el.style.animation = 'none';
  void el.offsetWidth;
  el.style.animation = name;
}

export function ComboHud({ handleRef, layerClass }: ComboHudProps) {
  const popsRef = useRef<HTMLDivElement>(null);
  const meterRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const multRef = useRef<HTMLSpanElement>(null);
  const bestRef = useRef<HTMLSpanElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const calloutRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const hideMeterLater = (ms: number) => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      hideTimerRef.current = setTimeout(() => {
        const meter = meterRef.current;
        if (!meter) return;
        meter.dataset.state = 'idle';
        meter.style.opacity = '0';
      }, ms);
    };
    handleRef.current = {
      hit(h, best) {
        const meter = meterRef.current;
        const bar = barRef.current;
        if (!meter || !bar || !countRef.current || !multRef.current || !bestRef.current) return;
        meter.dataset.count = String(h.count);
        meter.dataset.mult = String(h.mult);
        if (h.count < COMBO_SHOW_AT) return;
        if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
        meter.dataset.state = 'live';
        meter.style.opacity = '1';
        meter.style.color = h.mult > 1 ? '#FFD34D' : '#ffffff';
        countRef.current.textContent = `${h.count} combo`;
        multRef.current.textContent = h.mult > 1 ? `x${h.mult}` : '';
        bestRef.current.textContent = best > COMBO_SHOW_AT ? `best ${best}` : '';
        restartAnimation(meter, 'comboPunch 160ms ease-out');
        bar.style.transition = 'none';
        bar.style.transform = 'scaleX(1)';
        void bar.offsetWidth;
        bar.style.transition = `transform ${h.windowMs}ms linear`;
        bar.style.transform = 'scaleX(0)';
        if (h.tierUp) {
          const callout = calloutRef.current;
          if (callout) {
            callout.textContent = h.tierUp.label;
            restartAnimation(callout, `comboCallout ${CALLOUT_MS}ms ease-out forwards`);
          }
        }
      },
      lose(lost) {
        const meter = meterRef.current;
        if (!meter || meter.dataset.state !== 'live') return;
        meter.dataset.count = '0';
        meter.dataset.mult = '1';
        if (lost < COMBO_LOST_SHOW_AT) {
          hideMeterLater(0);
          return;
        }
        meter.dataset.state = 'lost';
        meter.style.color = '#ff6b6b';
        if (barRef.current) {
          barRef.current.style.transition = 'none';
          barRef.current.style.transform = 'scaleX(0)';
        }
        if (countRef.current) countRef.current.textContent = `${lost} combo lost`;
        if (multRef.current) multRef.current.textContent = '';
        restartAnimation(meter, `comboLost ${LOST_MS}ms ease-out forwards`);
        hideMeterLater(LOST_MS);
      },
      pop(x, y, text, kind) {
        const layer = popsRef.current;
        if (!layer) return;
        while (layer.childElementCount >= MAX_POPS) layer.firstElementChild?.remove();
        const el = document.createElement('div');
        el.textContent = text;
        el.dataset.kind = kind;
        el.className = `absolute font-black tabular-nums whitespace-nowrap [text-shadow:0_2px_10px_rgba(0,0,0,0.6)] ${POP_CLASS[kind]}`;
        const px = x + (Math.random() * 2 - 1) * POP_JITTER_PX;
        el.style.left = `${Math.max(POP_EDGE_PX, Math.min(window.innerWidth - POP_EDGE_PX, px))}px`;
        el.style.top = `${Math.max(POP_TOP_PX, Math.min(window.innerHeight - POP_EDGE_PX, y))}px`;
        el.style.animation = kind === 'crit' ? 'comboCritPop 900ms ease-out forwards' : 'comboPop 700ms ease-out forwards';
        el.addEventListener('animationend', () => el.remove(), { once: true });
        layer.appendChild(el);
      },
    };
    return () => {
      handleRef.current = null;
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, [handleRef]);

  return (
    <>
      <div ref={popsRef} data-testid="combo-pops" className={`pointer-events-none absolute inset-0 ${layerClass}`} />
      <div
        ref={meterRef}
        data-testid="combo-meter"
        data-state="idle"
        data-count="0"
        data-mult="1"
        className={`pointer-events-none absolute top-[150px] left-1/2 -translate-x-1/2 ${layerClass} flex flex-col items-center gap-1 opacity-0 transition-opacity duration-150 [text-shadow:0_0_3px_rgba(0,0,0,0.6),0_2px_12px_rgba(0,0,0,0.55)]`}
      >
        <div className="flex items-baseline gap-2 font-bold tabular-nums">
          <span ref={countRef} className="text-xl" />
          <span ref={multRef} className="text-3xl font-black" />
        </div>
        <div className="h-[4px] w-[120px] overflow-hidden rounded-full bg-white/15">
          <div ref={barRef} className="h-full w-full origin-left rounded-full bg-current" />
        </div>
        <span ref={bestRef} className="text-xs font-semibold text-white/50" />
      </div>
      <div
        ref={calloutRef}
        data-testid="combo-callout"
        className={`pointer-events-none absolute top-[380px] left-1/2 ${layerClass} whitespace-nowrap text-5xl font-black uppercase tracking-tight text-[#FFD34D] opacity-0 [text-shadow:0_0_4px_rgba(0,0,0,0.7),0_4px_24px_rgba(255,140,0,0.55)]`}
      />
    </>
  );
}
