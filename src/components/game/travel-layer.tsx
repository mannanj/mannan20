import type { CSSProperties, ReactNode } from 'react';

export type TravelState = 'here' | 'passed' | 'ahead';

export const TRAVEL_MS = 7000;
export const TRAVEL_PASS_SCALE = 1.8;
export const TRAVEL_AHEAD_SCALE = 0.42;
export const TRAVEL_OPEN_PCT = 160;
export const TRAVEL_SOFT_PCT = 24;
const PASS_FADE_AT = 0.8;

export function travelState<T>(id: T, scene: T | null, prev: T | null): TravelState {
  if (id === scene) return 'here';
  if (id === prev) return 'passed';
  return 'ahead';
}

export function travelStyle(state: TravelState, horizonPct: number): CSSProperties {
  const origin = `50% ${horizonPct}%`;
  const mask = `radial-gradient(circle at ${origin}, #000 var(--travel-r), transparent calc(var(--travel-r) + ${TRAVEL_SOFT_PCT}%))`;
  if (state === 'here') {
    return {
      zIndex: 2,
      opacity: 1,
      transform: 'scale(1)',
      transformOrigin: origin,
      ['--travel-r' as string]: `${TRAVEL_OPEN_PCT}%`,
      maskImage: mask,
      WebkitMaskImage: mask,
      transition: `transform ${TRAVEL_MS}ms cubic-bezier(0.12,0.6,0.25,1), --travel-r ${TRAVEL_MS}ms cubic-bezier(0.5,0,0.6,1), opacity 0ms`,
    };
  }
  if (state === 'passed') {
    return {
      zIndex: 1,
      opacity: 0,
      transform: `scale(${TRAVEL_PASS_SCALE})`,
      transformOrigin: origin,
      transition: `transform ${TRAVEL_MS}ms cubic-bezier(0.45,0,0.8,0.6), opacity ${TRAVEL_MS * (1 - PASS_FADE_AT)}ms linear ${TRAVEL_MS * PASS_FADE_AT}ms`,
    };
  }
  return {
    zIndex: 0,
    opacity: 0,
    transform: `scale(${TRAVEL_AHEAD_SCALE})`,
    transformOrigin: origin,
    ['--travel-r' as string]: '0%',
    maskImage: mask,
    WebkitMaskImage: mask,
    transition: 'none',
  };
}

interface TravelLayerProps {
  state: TravelState;
  horizonPct: number;
  testId?: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
}

export function TravelLayer({ state, horizonPct, testId, className = '', style, children }: TravelLayerProps) {
  return (
    <div data-testid={testId} data-travel={state} className={`absolute inset-0 will-change-transform ${className}`} style={{ ...style, ...travelStyle(state, horizonPct) }}>
      {children}
    </div>
  );
}
