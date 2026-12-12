'use client';

import { useEffect, useRef } from 'react';
import { TRAVEL_MS } from './travel-layer';

export type RushKind = 'tree' | 'bush' | 'grass' | 'rock' | 'bird';

export interface RushTone {
  near: string;
  far: string;
  kinds: RushKind[];
}

export const RUSH_TONES = {
  green: { near: '#0f2412', far: '#3b5a34', kinds: ['tree', 'tree', 'bush', 'grass', 'grass', 'bird'] },
  sand: { near: '#4a2f17', far: '#a87a4a', kinds: ['rock', 'rock', 'grass', 'bush', 'bird'] },
  stone: { near: '#1d1712', far: '#6d6050', kinds: ['rock', 'tree', 'bush', 'grass', 'bird'] },
  night: { near: '#05090f', far: '#24324a', kinds: ['tree', 'bush', 'grass', 'bird'] },
} satisfies Record<string, RushTone>;

const SPAWN_PER_MS = 0.06;
const NEAR_Z = 0.06;
const FLY_PER_MS = 0.00042;
const EASE_EDGE = 0.18;
const RUSH_SIZE_PX = 26;
const RUSH_MAX_PX = 1400;
const LEAF_CLUMPS = 18;

interface Thing {
  kind: RushKind;
  side: number;
  lane: number;
  z: number;
  seed: number;
}

export function rushIntensity(t: number): number {
  if (t <= 0 || t >= 1) return 0;
  if (t < EASE_EDGE) return t / EASE_EDGE;
  if (t > 1 - EASE_EDGE) return (1 - t) / EASE_EDGE;
  return 1;
}

export function projectRush(thing: Pick<Thing, 'side' | 'lane' | 'z'>, w: number, horizonY: number, h: number): { x: number; y: number; s: number } {
  const s = 1 / thing.z;
  const x = w / 2 + thing.side * thing.lane * w * 0.08 * s;
  const y = horizonY + (h - horizonY) * 0.06 * s;
  return { x, y, s };
}

function mix(a: string, b: string, t: number): string {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}

function drawThing(g: CanvasRenderingContext2D, th: Thing, x: number, y: number, s: number, color: string) {
  const u = Math.min(s * RUSH_SIZE_PX, RUSH_MAX_PX);
  g.fillStyle = color;
  g.strokeStyle = color;
  if (th.kind === 'tree') {
    g.lineWidth = u * 0.1;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.sin(th.seed * 9) * u * 0.15, y - u * 0.7, x + Math.sin(th.seed * 5) * u * 0.1, y - u * 1.3);
    g.stroke();
    for (let i = 0; i < LEAF_CLUMPS; i++) {
      const a = th.seed * 40 + i * 2.39;
      const r = u * 0.55 * Math.sqrt((i + 0.5) / LEAF_CLUMPS);
      g.beginPath();
      g.arc(x + Math.cos(a) * r, y - u * 1.45 + Math.sin(a) * r * 0.7, u * (0.12 + ((i * 7 + th.seed * 13) % 1) * 0.1), 0, Math.PI * 2);
      g.fill();
    }
  } else if (th.kind === 'bush') {
    for (let i = 0; i < LEAF_CLUMPS; i++) {
      const a = th.seed * 30 + i * 2.39;
      const r = u * 0.32 * Math.sqrt((i + 0.5) / LEAF_CLUMPS);
      g.beginPath();
      g.arc(x + Math.cos(a) * r * 1.4, y - u * 0.22 + Math.sin(a) * r * 0.6, u * (0.07 + ((i * 5 + th.seed * 11) % 1) * 0.07), 0, Math.PI * 2);
      g.fill();
    }
  } else if (th.kind === 'grass') {
    g.lineWidth = Math.max(1, u * 0.03);
    g.beginPath();
    for (let i = 0; i < 7; i++) {
      const bx = x + (i - 3) * u * 0.05;
      g.moveTo(bx, y);
      g.quadraticCurveTo(bx + Math.sin(th.seed + i) * u * 0.12, y - u * 0.3, bx + Math.sin(th.seed * 3 + i) * u * 0.2, y - u * (0.35 + (i % 3) * 0.08));
    }
    g.stroke();
  } else if (th.kind === 'rock') {
    g.beginPath();
    g.moveTo(x - u * 0.4, y);
    g.lineTo(x - u * 0.3, y - u * 0.25);
    g.lineTo(x - u * 0.05, y - u * (0.35 + (th.seed % 0.2)));
    g.lineTo(x + u * 0.3, y - u * 0.2);
    g.lineTo(x + u * 0.42, y);
    g.closePath();
    g.fill();
  } else {
    const flap = Math.sin(performance.now() / 90 + th.seed * 10) * u * 0.08;
    const by = y - u * 2.6 - th.seed * u;
    g.lineWidth = Math.max(1, u * 0.025);
    g.beginPath();
    g.moveTo(x - u * 0.18, by - flap);
    g.quadraticCurveTo(x - u * 0.08, by - u * 0.06, x, by);
    g.quadraticCurveTo(x + u * 0.08, by - u * 0.06, x + u * 0.18, by - flap);
    g.stroke();
  }
}

interface TravelRushProps {
  token: number;
  tone: RushTone;
  groundFrac: number;
}

export function TravelRush({ token, tone, groundFrac }: TravelRushProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const toneRef = useRef(tone);
  toneRef.current = tone;

  useEffect(() => {
    if (token === 0) return;
    const canvas = canvasRef.current;
    const g = canvas?.getContext('2d');
    if (!canvas || !g) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
    };
    resize();
    const things: Thing[] = [];
    const start = performance.now();
    let last = start;
    let owed = 0;
    let raf = 0;
    const frame = (now: number) => {
      const dt = Math.min(now - last, 50);
      last = now;
      const t = (now - start) / TRAVEL_MS;
      const k = rushIntensity(t);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      const horizonY = h * groundFrac;
      owed += dt * SPAWN_PER_MS * k;
      const kinds = toneRef.current.kinds;
      while (owed >= 1) {
        owed -= 1;
        things.push({ kind: kinds[Math.floor(Math.random() * kinds.length)], side: Math.random() < 0.5 ? -1 : 1, lane: 0.6 + Math.random() * 5, z: 1, seed: Math.random() });
      }
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      things.sort((a, b) => b.z - a.z);
      for (let i = things.length - 1; i >= 0; i--) {
        const th = things[i];
        th.z -= dt * FLY_PER_MS * (0.4 + k * 0.6) * Math.max(th.z, 0.15) * 4;
        if (th.z <= NEAR_Z) {
          things.splice(i, 1);
          continue;
        }
        const p = projectRush(th, w, horizonY, h);
        if (p.x < -w || p.x > w * 2) continue;
        const near = 1 - th.z;
        g.globalAlpha = Math.min(1, near * 2.2) * Math.max(k, things.length > 0 ? 0.6 : 0);
        drawThing(g, th, p.x, p.y, p.s, mix(toneRef.current.far, toneRef.current.near, near));
      }
      g.globalAlpha = 1;
      if (t < 1 || things.length > 0) raf = requestAnimationFrame(frame);
      else g.clearRect(0, 0, w, h);
    };
    raf = requestAnimationFrame(frame);
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      g.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [token, groundFrac]);

  return <canvas ref={canvasRef} data-testid="travel-rush" data-token={token} className="pointer-events-none absolute inset-0 z-[3] h-full w-full blur-[3px]" />;
}
