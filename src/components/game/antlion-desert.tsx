'use client';

import { useEffect, useRef } from 'react';
import { BURY_PX, PIT_DEPTH_PX, type PitPhase, type Point } from './antlion-pit';

export interface TrapView {
  phase: PitPhase;
  pit: Point;
  rim: number;
  progress: number;
  avalancheAt: number;
  side: 1 | -1;
}

interface AntlionDesertProps {
  groundFrac: number;
  trap: () => TrapView | null;
}

const MAX_DPR = 1.5;
const FRAME_MS = 30;
const TEX_SIZE = 256;
const SAND_GRAINS = 2400;
const TRAVEL_PX_PER_MS = 0.05;
const RIDGES = [
  { speed: 0.12, top: 0.3, amp: 0.16, color: '#d9a877', haze: 0.55, seed: 1 },
  { speed: 0.3, top: 0.44, amp: 0.13, color: '#c48a55', haze: 0.3, seed: 2 },
  { speed: 0.6, top: 0.58, amp: 0.1, color: '#ad7341', haze: 0.12, seed: 3 },
];
const RIDGE_PERIOD = 2400;
const PIT_SPACING = 560;
const PIT_RX = 90;
const PIT_RY_FRAC = 0.32;
const PIT_LANE_FRAC = 0.5;
const SPAWN_EVERY_MS = 1700;
const MAX_WALKERS = 14;
const FALL_CHANCE = 0.55;
const SLIDE_MS = 1300;
const SNAP_MS = 380;
const SINK_MS = 520;
const JAW_COLOR = '#4a2c16';
const ROCK_COLORS = ['#c9925a', '#8a5a32', '#e6c08a', '#6b4426'];
const GRAVITY = 0.0016;
const TRAP_OPEN_MS = 600;
const TRAP_JAW_PX = 150;
const FLING_ROCKS = 28;
const AVALANCHE_GRAINS = 46;

type Kind = 'ant' | 'chick' | 'beetle';

interface Walker {
  kind: Kind;
  wx: number;
  lane: number;
  dir: 1 | -1;
  speed: number;
  size: number;
  decided: Set<number>;
  fall: { pit: number; at: number; fromX: number; fromY: number } | null;
  dead: boolean;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
  size: number;
  color: string;
  slide: boolean;
}

function makeSand(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = TEX_SIZE;
  c.height = TEX_SIZE;
  const g = c.getContext('2d');
  if (!g) return c;
  g.fillStyle = '#d6a468';
  g.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
  for (let i = 0; i < SAND_GRAINS; i++) {
    const r = Math.random();
    g.fillStyle = r < 0.45 ? '#e8c28c' : r < 0.75 ? '#c08850' : r < 0.93 ? '#f6e2bf' : '#7a4f2a';
    const s = 0.6 + Math.random() * 1.8;
    g.beginPath();
    g.ellipse(Math.random() * TEX_SIZE, Math.random() * TEX_SIZE, s, s * 0.8, Math.random() * Math.PI, 0, Math.PI * 2);
    g.fill();
  }
  return c;
}

function ridgeHeight(x: number, seed: number): number {
  const u = (x / RIDGE_PERIOD) * Math.PI * 2;
  return 0.55 * Math.sin(u * 2 + seed) + 0.3 * Math.sin(u * 5 + seed * 2.3) + 0.15 * Math.sin(u * 11 + seed * 4.1);
}

function drawSky(g: CanvasRenderingContext2D, w: number, h: number): void {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#f4d29a');
  sky.addColorStop(0.5, '#efc287');
  sky.addColorStop(1, '#e0a86c');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  const sun = g.createRadialGradient(w * 0.78, h * 0.16, 0, w * 0.78, h * 0.16, h * 0.22);
  sun.addColorStop(0, 'rgba(255,250,225,1)');
  sun.addColorStop(0.18, 'rgba(255,240,200,0.9)');
  sun.addColorStop(1, 'rgba(255,220,160,0)');
  g.fillStyle = sun;
  g.fillRect(0, 0, w, h);
}

function drawRidges(g: CanvasRenderingContext2D, w: number, h: number, groundY: number, travel: number): void {
  for (const r of RIDGES) {
    g.beginPath();
    g.moveTo(0, groundY);
    for (let x = 0; x <= w; x += 8) {
      const y = h * r.top - ridgeHeight(x + travel * r.speed, r.seed) * h * r.amp;
      g.lineTo(x, Math.min(groundY, y));
    }
    g.lineTo(w, groundY);
    g.closePath();
    g.fillStyle = r.color;
    g.fill();
    g.fillStyle = `rgba(244,214,165,${r.haze})`;
    g.fill();
  }
}

function pitScreenX(i: number, travel: number): number {
  return i * PIT_SPACING - travel + PIT_SPACING * 0.5;
}

function drawPit(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, depth: number): void {
  const grad = g.createRadialGradient(x, y + ry * 0.3, 0, x, y, rx);
  grad.addColorStop(0, `rgba(60,32,12,${0.75 * depth})`);
  grad.addColorStop(0.35, `rgba(130,80,40,${0.6 * depth})`);
  grad.addColorStop(0.8, 'rgba(200,150,95,0.35)');
  grad.addColorStop(1, 'rgba(214,164,104,0)');
  g.beginPath();
  g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  g.fillStyle = grad;
  g.fill();
  g.beginPath();
  g.ellipse(x, y - ry * 0.15, rx * 0.98, ry * 0.92, 0, Math.PI * 1.05, Math.PI * 1.95);
  g.strokeStyle = 'rgba(255,236,200,0.55)';
  g.lineWidth = 2;
  g.stroke();
}

function drawJaws(g: CanvasRenderingContext2D, x: number, y: number, size: number, open: number): void {
  g.save();
  g.translate(x, y);
  g.fillStyle = JAW_COLOR;
  g.beginPath();
  g.ellipse(0, size * 0.25, size * 0.32, size * 0.22, 0, Math.PI, 0);
  g.fill();
  for (const d of [-1, 1]) {
    g.save();
    g.scale(d, 1);
    g.rotate(-0.25 - open * 0.75);
    g.beginPath();
    g.moveTo(size * 0.12, 0);
    g.quadraticCurveTo(size * 0.55, -size * 0.55, size * 0.08, -size * 1.05);
    g.quadraticCurveTo(size * 0.42, -size * 0.55, size * 0.02, -size * 0.04);
    g.closePath();
    g.fill();
    g.strokeStyle = JAW_COLOR;
    g.lineWidth = Math.max(1, size * 0.03);
    for (let i = 1; i < 5; i++) {
      const k = i / 5;
      const px = size * (0.12 + 0.3 * Math.sin(k * Math.PI) * 0.9);
      const py = -size * 1.0 * k;
      g.beginPath();
      g.moveTo(px * 0.7, py);
      g.lineTo(px * 0.7 - size * 0.12, py + size * 0.03);
      g.stroke();
    }
    g.restore();
  }
  g.restore();
}

function drawWalker(g: CanvasRenderingContext2D, wk: Walker, x: number, y: number, scale: number, t: number): void {
  const s = wk.size * scale;
  g.save();
  g.translate(x, y);
  g.scale(wk.dir, 1);
  const step = Math.sin(t * 0.025 * wk.speed * 10);
  if (wk.kind === 'ant') {
    g.strokeStyle = '#4a1a08';
    g.lineWidth = Math.max(0.8, s * 0.06);
    for (let i = -1; i <= 1; i++) {
      const sw = step * (i % 2 ? 1 : -1) * s * 0.25;
      g.beginPath();
      g.moveTo(i * s * 0.18, -s * 0.35);
      g.lineTo(i * s * 0.5 + sw, -s * 0.6);
      g.lineTo(i * s * 0.7 + sw, 0);
      g.stroke();
    }
    g.fillStyle = '#7a2a10';
    for (const [bx, r] of [[-s * 0.55, s * 0.3], [0, s * 0.18], [s * 0.38, s * 0.2]] as const) {
      g.beginPath();
      g.ellipse(bx, -s * 0.42, r, r * 0.8, 0, 0, Math.PI * 2);
      g.fill();
    }
    g.beginPath();
    g.moveTo(s * 0.5, -s * 0.5);
    g.quadraticCurveTo(s * 0.8, -s * 0.95, s * 0.95, -s * 0.8);
    g.stroke();
  } else if (wk.kind === 'chick') {
    g.fillStyle = '#f7c948';
    g.beginPath();
    g.ellipse(0, -s * 0.45, s * 0.38, s * 0.32, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.arc(s * 0.3, -s * 0.8, s * 0.2, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#e8772e';
    g.beginPath();
    g.moveTo(s * 0.48, -s * 0.84);
    g.lineTo(s * 0.64, -s * 0.78);
    g.lineTo(s * 0.48, -s * 0.72);
    g.fill();
    g.fillStyle = '#d33';
    g.beginPath();
    g.arc(s * 0.28, -s * 1.0, s * 0.07, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#111';
    g.beginPath();
    g.arc(s * 0.36, -s * 0.84, s * 0.04, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#e8772e';
    g.lineWidth = Math.max(0.8, s * 0.05);
    g.beginPath();
    g.moveTo(-s * 0.05, -s * 0.15);
    g.lineTo(-s * 0.05 + step * s * 0.12, 0);
    g.moveTo(s * 0.1, -s * 0.15);
    g.lineTo(s * 0.1 - step * s * 0.12, 0);
    g.stroke();
  } else {
    g.strokeStyle = '#1c1410';
    g.lineWidth = Math.max(0.8, s * 0.05);
    for (let i = -1; i <= 1; i++) {
      g.beginPath();
      g.moveTo(i * s * 0.22, -s * 0.25);
      g.lineTo(i * s * 0.4 + step * s * 0.1 * (i % 2 ? 1 : -1), 0);
      g.stroke();
    }
    g.fillStyle = '#2a1f18';
    g.beginPath();
    g.ellipse(0, -s * 0.35, s * 0.45, s * 0.28, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.beginPath();
    g.ellipse(-s * 0.1, -s * 0.45, s * 0.2, s * 0.08, -0.2, 0, Math.PI * 2);
    g.fill();
  }
  g.restore();
}

function spray(parts: Particle[], x: number, y: number, n: number, power: number): void {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.6;
    const v = power * (0.5 + Math.random());
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: 900 + Math.random() * 700, size: 1.5 + Math.random() * 3.5, color: ROCK_COLORS[i % ROCK_COLORS.length], slide: false });
  }
}

function avalanche(parts: Particle[], from: Point, to: Point, n: number): void {
  for (let i = 0; i < n; i++) {
    const k = Math.random();
    const x = from.x + (Math.random() - 0.5) * 60;
    const y = from.y - 20 + Math.random() * 30;
    const dx = to.x - x;
    const dy = to.y - y;
    const d = Math.hypot(dx, dy) || 1;
    const v = 0.15 + k * 0.25;
    parts.push({ x, y, vx: (dx / d) * v, vy: (dy / d) * v, life: -k * 400, max: 1100, size: 1.5 + Math.random() * 2.5, color: ROCK_COLORS[(i + 1) % ROCK_COLORS.length], slide: true });
  }
}

export function AntlionDesert({ groundFrac, trap }: AntlionDesertProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const portsRef = useRef({ groundFrac, trap });
  portsRef.current = { groundFrac, trap };

  useEffect(() => {
    const canvas = canvasRef.current;
    const g = canvas?.getContext('2d');
    if (!canvas || !g) return;
    const sand = g.createPattern(makeSand(), 'repeat');
    if (!sand) return;
    let w = 0;
    let h = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      w = window.innerWidth;
      h = window.innerHeight;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);
    const walkers: Walker[] = [];
    const parts: Particle[] = [];
    let travel = 0;
    let nextSpawn = 0;
    let lastAvalanche = -Infinity;
    let trapSeenAt = -1;
    let trapGrabSprayed = false;
    const begin = performance.now();
    let last = begin;
    let drawnAt = 0;
    let raf = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      if (now - drawnAt < FRAME_MS) return;
      drawnAt = now;
      const dt = Math.min(100, now - last);
      last = now;
      const t = now - begin;
      const ports = portsRef.current;
      const groundY = h * ports.groundFrac;
      const laneTop = groundY + 10;
      const laneH = h - laneTop - 10;
      const view = ports.trap();
      const trapped = view !== null && view.phase !== 'idle' && view.phase !== 'gone';
      if (!trapped) travel += dt * TRAVEL_PX_PER_MS;
      drawSky(g, w, h);
      drawRidges(g, w, h, groundY, travel);
      g.save();
      g.translate(-travel % TEX_SIZE, 0);
      g.fillStyle = sand;
      g.fillRect(travel % TEX_SIZE, groundY, w + TEX_SIZE, h - groundY);
      g.restore();
      const shade = g.createLinearGradient(0, groundY, 0, h);
      shade.addColorStop(0, 'rgba(255,230,190,0.35)');
      shade.addColorStop(1, 'rgba(120,70,30,0.25)');
      g.fillStyle = shade;
      g.fillRect(0, groundY, w, h - groundY);
      const pitY = laneTop + laneH * PIT_LANE_FRAC;
      const first = Math.floor((travel - PIT_SPACING) / PIT_SPACING);
      const pits: { i: number; x: number }[] = [];
      for (let i = first; pitScreenX(i, travel) < w + PIT_RX; i++) {
        const x = pitScreenX(i, travel);
        if (x < -PIT_RX) continue;
        pits.push({ i, x });
        drawPit(g, x, pitY, PIT_RX, PIT_RX * PIT_RY_FRAC, 1);
      }
      if (t >= nextSpawn && walkers.length < MAX_WALKERS) {
        nextSpawn = t + SPAWN_EVERY_MS * (0.6 + Math.random() * 0.8);
        const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
        const r = Math.random();
        const kind: Kind = r < 0.5 ? 'ant' : r < 0.8 ? 'chick' : 'beetle';
        walkers.push({ kind, wx: dir === 1 ? travel - 40 : travel + w + 40, lane: 0.2 + Math.random() * 0.75, dir, speed: 0.03 + Math.random() * 0.05, size: kind === 'ant' ? 16 + Math.random() * 6 : kind === 'chick' ? 20 + Math.random() * 6 : 14, decided: new Set(), fall: null, dead: false });
      }
      for (const wk of walkers) {
        const laneY = laneTop + laneH * wk.lane;
        if (!wk.fall) {
          wk.wx += wk.dir * wk.speed * dt;
          const sx = wk.wx - travel;
          for (const p of pits) {
            if (wk.decided.has(p.i)) continue;
            if (Math.abs(sx - p.x) < PIT_RX * 0.7 && Math.abs(laneY - pitY) < PIT_RX * PIT_RY_FRAC * 1.6) {
              wk.decided.add(p.i);
              if (Math.random() < FALL_CHANCE) wk.fall = { pit: p.i, at: t, fromX: sx, fromY: laneY };
            }
          }
          if (sx < -80 || sx > w + 80) wk.dead = true;
          if (!wk.dead) drawWalker(g, wk, sx, laneY, 1, t);
          continue;
        }
        const px = pitScreenX(wk.fall.pit, travel);
        const since = t - wk.fall.at;
        if (since < SLIDE_MS) {
          const k = since / SLIDE_MS;
          const a = k * Math.PI * 3;
          const x = wk.fall.fromX + (px - wk.fall.fromX) * k + Math.cos(a) * (1 - k) * 18;
          const y = wk.fall.fromY + (pitY - wk.fall.fromY) * k + Math.sin(a) * (1 - k) * 6;
          drawWalker(g, wk, x, y, 1 - k * 0.25, t * 2);
        } else if (since < SLIDE_MS + SNAP_MS + SINK_MS) {
          const snapK = Math.min(1, (since - SLIDE_MS) / SNAP_MS);
          if (snapK < 0.15 && since - SLIDE_MS < FRAME_MS * 1.5) spray(parts, px, pitY, 14, 0.35);
          const sinkK = Math.max(0, (since - SLIDE_MS - SNAP_MS) / SINK_MS);
          g.save();
          g.globalAlpha = 1 - sinkK;
          drawWalker(g, wk, px, pitY + sinkK * 10, 0.75 * (1 - sinkK * 0.5), t * 3);
          g.restore();
          drawJaws(g, px, pitY + 6, 34 * (1 - sinkK * 0.6), 1 - snapK);
        } else {
          wk.dead = true;
        }
      }
      for (let i = walkers.length - 1; i >= 0; i--) if (walkers[i].dead) walkers.splice(i, 1);
      if (view && trapped) {
        if (trapSeenAt < 0) trapSeenAt = t;
        const open = Math.min(1, (t - trapSeenAt) / TRAP_OPEN_MS);
        const rx = view.rim * open;
        drawPit(g, view.pit.x, view.pit.y - PIT_DEPTH_PX * 0.35, rx, rx * 0.55, 1.25);
        const snapping = view.phase === 'struggle' ? 0.5 + 0.5 * Math.sin(t * 0.012) : view.phase === 'grab' ? 0.1 : 0.7;
        drawJaws(g, view.pit.x, view.pit.y + 30, TRAP_JAW_PX * open, snapping);
        if (view.avalancheAt !== lastAvalanche && view.avalancheAt > 0) {
          lastAvalanche = view.avalancheAt;
          spray(parts, view.pit.x, view.pit.y, FLING_ROCKS, 0.55);
          const slope = { x: view.pit.x + view.rim * 0.85 * view.side, y: view.pit.y - PIT_DEPTH_PX };
          avalanche(parts, slope, view.pit, AVALANCHE_GRAINS);
          avalanche(parts, { x: view.pit.x - view.rim * 0.85 * view.side, y: slope.y }, view.pit, AVALANCHE_GRAINS / 2);
        }
        if (view.phase === 'grab' && !trapGrabSprayed) {
          trapGrabSprayed = true;
          spray(parts, view.pit.x, view.pit.y, 40, 0.7);
        }
      } else {
        trapSeenAt = -1;
        trapGrabSprayed = false;
      }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.life += dt;
        if (p.life < 0) continue;
        if (!p.slide) p.vy += GRAVITY * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.life > p.max || p.y > h) {
          parts.splice(i, 1);
          continue;
        }
        g.globalAlpha = Math.min(1, 1.4 - p.life / p.max);
        g.fillStyle = p.color;
        g.beginPath();
        g.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        g.fill();
      }
      g.globalAlpha = 1;
      if (view && view.phase === 'grab') {
        g.fillStyle = 'rgba(214,164,104,0.9)';
        g.beginPath();
        g.ellipse(view.pit.x, view.pit.y + BURY_PX * 0.2, view.rim * 0.35, 16, 0, 0, Math.PI * 2);
        g.fill();
      }
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} data-testid="antlion-desert" className="pointer-events-none absolute inset-0 h-full w-full animate-[octoIn_900ms_ease-out]" />;
}
