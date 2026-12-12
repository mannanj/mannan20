'use client';

import { useEffect, useRef } from 'react';

export const VORTEX_MS = 2600;
export const VORTEX_PEAK = 0.4;
const GRAINS = 1400;
const LEAVES = 60;
const SPIN_PER_MS = 0.006;
const EYE_MAX_FRAC = 0.09;
const LENS_RING_PX = 3;

export interface VortexPalette {
  dust: string[];
  leaf: string;
  glow: string;
}

export const DUST_PALETTE: VortexPalette = { dust: ['#c9a06a', '#a97c48', '#e4c79a', '#7a5532'], leaf: '#5d6b2e', glow: '#fff3d6' };

export function vortexStrength(t: number): number {
  if (t <= 0 || t >= 1) return 0;
  if (t < VORTEX_PEAK) return Math.sin((t / VORTEX_PEAK) * (Math.PI / 2));
  return Math.cos(((t - VORTEX_PEAK) / (1 - VORTEX_PEAK)) * (Math.PI / 2));
}

export function grainRadius(base: number, strength: number, maxR: number): number {
  return maxR * (1 - strength * 0.85) * base + maxR * 0.03;
}

interface Grain {
  base: number;
  angle: number;
  speed: number;
  size: number;
  color: string;
  leaf: boolean;
}

interface NaturalWormholeProps {
  token: number;
  origin: () => { x: number; y: number };
  palette?: VortexPalette;
}

export function NaturalWormhole({ token, origin, palette = DUST_PALETTE }: NaturalWormholeProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const originRef = useRef(origin);
  originRef.current = origin;

  useEffect(() => {
    if (token === 0) return;
    const canvas = canvasRef.current;
    const g = canvas?.getContext('2d');
    if (!canvas || !g) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(window.innerWidth * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    const grains: Grain[] = Array.from({ length: GRAINS + LEAVES }, (_, i) => ({
      base: Math.sqrt(Math.random()),
      angle: Math.random() * Math.PI * 2,
      speed: 0.6 + Math.random() * 0.8,
      size: 1 + Math.random() * 3,
      color: palette.dust[i % palette.dust.length],
      leaf: i >= GRAINS,
    }));
    const start = performance.now();
    let last = start;
    let raf = 0;
    const frame = (now: number) => {
      const dt = Math.min(now - last, 50);
      last = now;
      const t = (now - start) / VORTEX_MS;
      const k = vortexStrength(t);
      const w = window.innerWidth;
      const h = window.innerHeight;
      const o = originRef.current();
      const maxR = Math.hypot(w, h) * 0.75;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, h);
      for (const gr of grains) {
        const r = grainRadius(gr.base, k, maxR);
        gr.angle += (dt * SPIN_PER_MS * gr.speed * (0.3 + k * 2.2) * maxR * 0.25) / Math.max(r, 30);
        const x = o.x + Math.cos(gr.angle) * r;
        const y = o.y + Math.sin(gr.angle) * r * 0.62;
        const alpha = Math.min(1, k * 1.6) * (0.35 + 0.65 * (1 - gr.base));
        if (alpha <= 0.01) continue;
        g.globalAlpha = alpha;
        if (gr.leaf) {
          g.fillStyle = palette.leaf;
          g.save();
          g.translate(x, y);
          g.rotate(gr.angle * 3);
          g.beginPath();
          g.ellipse(0, 0, gr.size * 3, gr.size * 1.3, 0, 0, Math.PI * 2);
          g.fill();
          g.restore();
        } else {
          g.strokeStyle = gr.color;
          g.lineWidth = gr.size;
          g.beginPath();
          g.arc(o.x, o.y, r, gr.angle - 0.08 * (0.5 + k), gr.angle);
          g.stroke();
        }
      }
      const eye = Math.min(w, h) * EYE_MAX_FRAC * k;
      if (eye > 1) {
        g.globalAlpha = k;
        const glow = g.createRadialGradient(o.x, o.y, 0, o.x, o.y, eye * 2.2);
        glow.addColorStop(0, palette.glow);
        glow.addColorStop(0.45, `${palette.glow}aa`);
        glow.addColorStop(1, `${palette.glow}00`);
        g.fillStyle = glow;
        g.beginPath();
        g.arc(o.x, o.y, eye * 2.2, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = palette.glow;
        g.lineWidth = LENS_RING_PX;
        g.beginPath();
        g.ellipse(o.x, o.y, eye * 1.25, eye * 0.8, (now - start) * 0.002, 0.2, Math.PI * 1.7);
        g.stroke();
      }
      g.globalAlpha = 1;
      if (t < 1) raf = requestAnimationFrame(frame);
      else g.clearRect(0, 0, w, h);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [token, palette]);

  return <canvas ref={canvasRef} data-testid="wormhole-flash" data-token={token} className="pointer-events-none fixed inset-0 z-[70] h-full w-full" />;
}
