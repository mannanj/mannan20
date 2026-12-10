'use client';

import { useEffect, useRef } from 'react';
import { revealStep, cameraAt, type OctoMoment } from './octopus-reveal';

const MAX_DPR = 1.5;
const FRAME_MS = 30;
const WORMHOLE_MS = 3800;
const WORMHOLE_FADE_MS = 1100;
const WORMHOLE_RINGS = 28;
const WORMHOLE_SPEED = 0.00042;
const WORMHOLE_STREAKS = 70;
const TEX_SIZE = 512;
const TEX_BUMPS = 2600;
const TEX_BLOTCHES = 40;
const SKIN_BUMP_SCALE = 0.16;
const GROUND_BUMP_SCALE = 0.45;
const FAR_LAYER_ZOOM = 0.12;
const OCTO_CENTER = { x: 0.5, y: 0.4 };
const MANTLE = { rx: 0.26, ry: 0.31, wobble: 0.035 };
const EYE = { dx: -0.15, dy: 0.2, rx: 0.062, ry: 0.048 };
const EYE_RIGHT_DX = 0.15;
const BLINK_EVERY_MS = 6500;
const BLINK_MS = 260;
const ARMS = 8;
const ARM_SEGMENTS = 26;
const ARM_LENGTH = 1.25;
const ARM_BASE_WIDTH = 0.085;
const ARM_TIP_WIDTH = 0.004;
const ARM_WAVE = 0.55;
const ARM_WAVE_SPEED = 0.00055;
const OCTO_DRIFT_X = 0.04;
const OCTO_DRIFT_MS = 26_000;
const PLANET_RADIUS_W = 1.7;
const PLANET_ARMS = 6;
const PLANET_ARM_LEN = 0.26;
const PLANET_EYE_EVERY_MS = 13_000;
const PLANET_EYE_OPEN_MS = 2600;
const ANTS_PER_HOLE = 84;
const ANT_COLUMNS = 7;
const SKIN_DARK = '#3b1f10';
const SUCKER = '#f1dcc0';
const SUCKER_RING = '#b98e6a';

interface Hole {
  x: number;
  y: number;
  r: number;
  tilt: number;
}

interface Planet {
  x: number;
  y: number;
  r: number;
  color: string;
  beast: 'snail-giraffe' | 'walking-whale' | 'antlered-jelly';
}

const HOLES: Hole[] = [
  { x: 0.36, y: 0.15, r: 0.032, tilt: -0.35 },
  { x: 0.07, y: 0.42, r: 0.022, tilt: 0.4 },
];

const PLANETS: Planet[] = [
  { x: 0.13, y: 0.17, r: 0.045, color: '#8fd3c9', beast: 'snail-giraffe' },
  { x: 0.84, y: 0.13, r: 0.034, color: '#e3a3b5', beast: 'walking-whale' },
  { x: 0.7, y: 0.33, r: 0.022, color: '#e8d29a', beast: 'antlered-jelly' },
];

const STAR_COUNT = 140;

interface OctopusWorldProps {
  groundFrac: number;
  farness: () => number;
  onMoment: (moment: OctoMoment) => void;
}

function makeSkin(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = TEX_SIZE;
  c.height = TEX_SIZE;
  const g = c.getContext('2d');
  if (!g) return c;
  g.fillStyle = '#2a1208';
  g.fillRect(0, 0, TEX_SIZE, TEX_SIZE);
  const wrap = (fn: (x: number, y: number) => void, x: number, y: number, reach = TEX_SIZE) => {
    const xs = [0, ...(x < reach ? [TEX_SIZE] : []), ...(x > TEX_SIZE - reach ? [-TEX_SIZE] : [])];
    const ys = [0, ...(y < reach ? [TEX_SIZE] : []), ...(y > TEX_SIZE - reach ? [-TEX_SIZE] : [])];
    for (const ox of xs) for (const oy of ys) fn(x + ox, y + oy);
  };
  for (let i = 0; i < TEX_BLOTCHES; i++) {
    const x = Math.random() * TEX_SIZE;
    const y = Math.random() * TEX_SIZE;
    const r = 40 + Math.random() * 90;
    wrap((px, py) => {
      const grad = g.createRadialGradient(px, py, 0, px, py, r);
      grad.addColorStop(0, Math.random() < 0.5 ? 'rgba(40,18,8,0.55)' : 'rgba(170,110,60,0.35)');
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(px - r, py - r, r * 2, r * 2);
    }, x, y, r);
  }
  for (let i = 0; i < TEX_BUMPS; i++) {
    const x = Math.random() * TEX_SIZE;
    const y = Math.random() * TEX_SIZE;
    const r = 4 + Math.random() ** 2 * 16;
    const sq = 0.6 + Math.random() * 0.5;
    const rot = Math.random() * Math.PI;
    const tone = Math.random();
    wrap((px, py) => {
      g.beginPath();
      g.ellipse(px + r * 0.25, py + r * 0.3, r * 1.15, r * sq * 1.15, rot, 0, Math.PI * 2);
      g.fillStyle = 'rgba(22,8,2,0.6)';
      g.fill();
      const grad = g.createRadialGradient(px - r * 0.3, py - r * 0.35, 0, px, py, r);
      grad.addColorStop(0, tone < 0.25 ? '#e9b47a' : tone < 0.6 ? '#b8743c' : '#8a4f26');
      grad.addColorStop(0.55, tone < 0.6 ? '#7a4220' : '#5c2f15');
      grad.addColorStop(1, '#2e1408');
      g.beginPath();
      g.ellipse(px, py, r, r * sq, rot, 0, Math.PI * 2);
      g.fillStyle = grad;
      g.fill();
      g.beginPath();
      g.ellipse(px - r * 0.3, py - r * 0.35, r * 0.22, r * 0.12, rot, 0, Math.PI * 2);
      g.fillStyle = 'rgba(255,236,200,0.55)';
      g.fill();
    }, x, y, r * 1.5);
  }
  return c;
}

interface Stars {
  x: Float32Array;
  y: Float32Array;
  s: Float32Array;
}

function makeStars(): Stars {
  const x = new Float32Array(STAR_COUNT);
  const y = new Float32Array(STAR_COUNT);
  const s = new Float32Array(STAR_COUNT);
  for (let i = 0; i < STAR_COUNT; i++) {
    x[i] = Math.random();
    y[i] = Math.random() * 0.8;
    s[i] = 0.4 + Math.random() * 1.3;
  }
  return { x, y, s };
}

interface Ant {
  col: number;
  lag: number;
  id: number;
}

function makeAnts(): Ant[] {
  return Array.from({ length: ANTS_PER_HOLE }, (_, id) => ({ col: id % ANT_COLUMNS, lag: Math.floor(id / ANT_COLUMNS), id }));
}

function drawWormhole(g: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  const cx = w / 2 + Math.sin(t * 0.0013) * w * 0.04;
  const cy = h * 0.45 + Math.cos(t * 0.0011) * h * 0.04;
  g.fillStyle = '#020108';
  g.fillRect(0, 0, w, h);
  const reach = Math.hypot(w, h);
  for (let i = WORMHOLE_RINGS - 1; i >= 0; i--) {
    const z = (((i / WORMHOLE_RINGS) - t * WORMHOLE_SPEED) % 1 + 1) % 1;
    const r = (reach * 0.06) / (z + 0.04);
    if (r > reach * 1.4) continue;
    const hue = 255 + Math.sin(i * 0.7 + t * 0.002) * 70;
    g.beginPath();
    g.ellipse(cx + Math.sin(z * 9 + t * 0.003) * 18, cy + Math.cos(z * 7 + t * 0.003) * 14, r, r * 0.9, z * 2 + t * 0.0009, 0, Math.PI * 2);
    g.strokeStyle = `hsla(${hue}, 90%, ${55 + (1 - z) * 20}%, ${0.15 + (1 - z) * 0.6})`;
    g.lineWidth = 2 + (1 - z) * 16;
    g.stroke();
  }
  for (let i = 0; i < WORMHOLE_STREAKS; i++) {
    const a = (i / WORMHOLE_STREAKS) * Math.PI * 2 + t * 0.0004;
    const z = (((i * 0.137) - t * WORMHOLE_SPEED * 1.6) % 1 + 1) % 1;
    const r0 = (reach * 0.05) / (z + 0.05);
    const r1 = r0 * 1.25;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
    g.strokeStyle = `rgba(200,240,255,${0.15 + (1 - z) * 0.5})`;
    g.lineWidth = 1.5;
    g.stroke();
  }
  const core = g.createRadialGradient(cx, cy, 0, cx, cy, reach * 0.12);
  core.addColorStop(0, 'rgba(255,255,255,0.95)');
  core.addColorStop(0.3, 'rgba(150,120,255,0.5)');
  core.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = core;
  g.fillRect(0, 0, w, h);
}

function drawSky(g: CanvasRenderingContext2D, w: number, h: number, stars: Stars, t: number): void {
  const sky = g.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#07051a');
  sky.addColorStop(0.45, '#1a0f33');
  sky.addColorStop(0.8, '#2d1a3a');
  g.fillStyle = sky;
  g.fillRect(0, 0, w, h);
  const neb = g.createRadialGradient(w * 0.62, h * 0.22, 0, w * 0.62, h * 0.22, w * 0.45);
  neb.addColorStop(0, 'rgba(60,160,150,0.22)');
  neb.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = neb;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < STAR_COUNT; i++) {
    const tw = 0.55 + 0.45 * Math.sin(t * 0.002 + i * 1.7);
    g.fillStyle = `rgba(255,250,235,${0.35 + 0.5 * tw})`;
    g.fillRect(stars.x[i] * w, stars.y[i] * h, stars.s[i], stars.s[i]);
  }
}

function drawHole(g: CanvasRenderingContext2D, hole: Hole, w: number, h: number, ants: Ant[], t: number): void {
  const x = hole.x * w;
  const y = hole.y * h;
  const r = hole.r * h;
  const halo = g.createRadialGradient(x, y, r, x, y, r * 4);
  halo.addColorStop(0, 'rgba(190,140,255,0.32)');
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = halo;
  g.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
  g.save();
  g.translate(x, y);
  g.rotate(hole.tilt);
  const disk = g.createRadialGradient(0, 0, r, 0, 0, r * 2.6);
  disk.addColorStop(0, 'rgba(255,240,200,0.95)');
  disk.addColorStop(0.3, 'rgba(255,150,60,0.85)');
  disk.addColorStop(0.7, 'rgba(220,60,140,0.45)');
  disk.addColorStop(1, 'rgba(120,40,160,0)');
  g.beginPath();
  g.ellipse(0, 0, r * 2.6, r * 0.9, 0, 0, Math.PI * 2);
  g.fillStyle = disk;
  g.fill();
  g.restore();
  for (const ant of ants) {
    const speed = 0.5 + 0.5 * Math.max(0, Math.sin(t * 0.0035 + ant.col * 1.9));
    const travel = (t * 0.00005 * speed + ant.col / ANT_COLUMNS - ant.lag * 0.018) % 1;
    const u = (travel + 1) % 1;
    const rho = r * (2.9 - 1.9 * u);
    const theta = ant.col * ((Math.PI * 2) / ANT_COLUMNS) + u * Math.PI * 3.2;
    const jitter = Math.sin(t * 0.04 + ant.id * 3.1) * 0.9;
    const ax = Math.cos(theta) * (rho + jitter);
    const ay = Math.sin(theta) * (rho + jitter) * 0.36;
    const c = Math.cos(hole.tilt);
    const s = Math.sin(hole.tilt);
    const px = x + ax * c - ay * s;
    const py = y + ax * s + ay * c;
    const heading = theta + Math.PI / 2 + hole.tilt;
    const size = Math.max(0.8, r * 0.05) * (0.55 + 0.45 * (1 - u));
    g.fillStyle = '#050208';
    for (const k of [-1.3, 0, 1.4]) {
      g.beginPath();
      g.arc(px + Math.cos(heading) * k * size, py + Math.sin(heading) * k * size * 0.5, size * (k > 1 ? 0.85 : 0.6), 0, Math.PI * 2);
      g.fill();
    }
  }
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = '#000';
  g.fill();
  g.strokeStyle = 'rgba(255,230,190,0.85)';
  g.lineWidth = Math.max(1, r * 0.08);
  g.stroke();
  g.save();
  g.translate(x, y);
  g.rotate(hole.tilt);
  g.beginPath();
  g.ellipse(0, 0, r * 2.6, r * 0.9, 0, Math.PI, Math.PI * 2);
  g.strokeStyle = 'rgba(255,170,90,0.5)';
  g.lineWidth = r * 0.35;
  g.stroke();
  g.restore();
}

function drawBeast(g: CanvasRenderingContext2D, p: Planet, x: number, y: number, r: number, t: number): void {
  g.save();
  g.translate(x, y - r);
  g.fillStyle = '#000';
  g.strokeStyle = '#000';
  g.lineCap = 'round';
  const k = r / 40;
  const bob = Math.sin(t * 0.002 + x) * 1.5 * k;
  if (p.beast === 'snail-giraffe') {
    g.beginPath();
    g.ellipse(-6 * k, -10 * k + bob, 14 * k, 11 * k, 0, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 4 * k;
    g.beginPath();
    g.moveTo(6 * k, -4 * k);
    g.quadraticCurveTo(14 * k, -30 * k, 10 * k + Math.sin(t * 0.0015) * 4 * k, -52 * k);
    g.stroke();
    g.beginPath();
    g.ellipse(12 * k + Math.sin(t * 0.0015) * 4 * k, -55 * k, 6 * k, 3.5 * k, 0.3, 0, Math.PI * 2);
    g.fill();
    g.lineWidth = 1.4 * k;
    for (const d of [-1, 1]) {
      g.beginPath();
      g.moveTo(12 * k, -58 * k);
      g.lineTo(12 * k + d * 5 * k, -66 * k);
      g.stroke();
    }
  } else if (p.beast === 'walking-whale') {
    g.beginPath();
    g.ellipse(0, -20 * k + bob, 22 * k, 9 * k, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(20 * k, -20 * k + bob);
    g.lineTo(32 * k, -28 * k + bob);
    g.lineTo(31 * k, -14 * k + bob);
    g.closePath();
    g.fill();
    g.lineWidth = 1.8 * k;
    for (let i = 0; i < 6; i++) {
      const lx = -15 * k + i * 6 * k;
      const swing = Math.sin(t * 0.006 + i * 1.3) * 3 * k;
      g.beginPath();
      g.moveTo(lx, -13 * k + bob);
      g.lineTo(lx + swing, 0);
      g.stroke();
    }
  } else {
    g.beginPath();
    g.arc(0, -30 * k + bob, 11 * k, Math.PI, 0);
    g.closePath();
    g.fill();
    g.lineWidth = 1.3 * k;
    for (let i = 0; i < 5; i++) {
      const lx = -8 * k + i * 4 * k;
      g.beginPath();
      g.moveTo(lx, -30 * k + bob);
      g.quadraticCurveTo(lx + Math.sin(t * 0.003 + i) * 4 * k, -15 * k, lx, 0);
      g.stroke();
    }
    g.lineWidth = 1.8 * k;
    for (const d of [-1, 1]) {
      g.beginPath();
      g.moveTo(d * 4 * k, -40 * k + bob);
      g.lineTo(d * 10 * k, -52 * k + bob);
      g.lineTo(d * 16 * k, -50 * k + bob);
      g.moveTo(d * 8 * k, -48 * k + bob);
      g.lineTo(d * 5 * k, -56 * k + bob);
      g.stroke();
    }
  }
  g.restore();
}

function drawPlanets(g: CanvasRenderingContext2D, w: number, h: number, t: number): void {
  for (const p of PLANETS) {
    const x = p.x * w;
    const y = p.y * h;
    const r = p.r * h;
    const grad = g.createRadialGradient(x - r * 0.4, y - r * 0.4, r * 0.1, x, y, r);
    grad.addColorStop(0, p.color);
    grad.addColorStop(1, '#1b1030');
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = grad;
    g.fill();
    drawBeast(g, p, x, y + r * 0.08, r * 0.9, t);
  }
}

function drawArm(g: CanvasRenderingContext2D, skin: CanvasPattern, bx: number, by: number, angle: number, length: number, width: number, t: number, phase: number, curl: number, suckers: boolean): void {
  const seg = length / ARM_SEGMENTS;
  const pts: { x: number; y: number; a: number; w: number }[] = [];
  let x = bx;
  let y = by;
  let a = angle;
  for (let i = 0; i <= ARM_SEGMENTS; i++) {
    const f = i / ARM_SEGMENTS;
    const wv = width * (1 - f) + ARM_TIP_WIDTH * f * (width / ARM_BASE_WIDTH);
    pts.push({ x, y, a, w: wv });
    a += curl * f * 0.16 + Math.sin(t * ARM_WAVE_SPEED + phase + f * 4.2) * ARM_WAVE * 0.09 * (0.3 + f);
    x += Math.cos(a) * seg;
    y += Math.sin(a) * seg;
  }
  g.beginPath();
  pts.forEach((p, i) => {
    const ox = Math.cos(p.a + Math.PI / 2) * p.w;
    const oy = Math.sin(p.a + Math.PI / 2) * p.w;
    if (i === 0) g.moveTo(p.x + ox, p.y + oy);
    else g.lineTo(p.x + ox, p.y + oy);
  });
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    g.lineTo(p.x - Math.cos(p.a + Math.PI / 2) * p.w, p.y - Math.sin(p.a + Math.PI / 2) * p.w);
  }
  g.closePath();
  g.fillStyle = skin;
  g.fill();
  g.strokeStyle = SKIN_DARK;
  g.lineWidth = Math.max(1, width * 0.06);
  g.stroke();
  if (!suckers) return;
  for (let i = 2; i < pts.length - 2; i += 1) {
    const p = pts[i];
    const sr = p.w * 0.42;
    if (sr < 0.8) continue;
    const off = p.w * 0.55;
    const sx = p.x - Math.cos(p.a + Math.PI / 2) * off;
    const sy = p.y - Math.sin(p.a + Math.PI / 2) * off;
    g.beginPath();
    g.ellipse(sx, sy, sr, sr * 0.8, p.a, 0, Math.PI * 2);
    g.fillStyle = SUCKER;
    g.fill();
    g.beginPath();
    g.ellipse(sx, sy, sr * 0.5, sr * 0.38, p.a, 0, Math.PI * 2);
    g.fillStyle = SUCKER_RING;
    g.fill();
  }
}

function drawEye(g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, t: number, lookX: number): void {
  const since = t % BLINK_EVERY_MS;
  const lid = since < BLINK_MS ? Math.sin((since / BLINK_MS) * Math.PI) : 0;
  g.beginPath();
  g.ellipse(x, y, rx * 1.35, ry * 1.5, 0, 0, Math.PI * 2);
  g.fillStyle = '#5a3018';
  g.fill();
  const iris = g.createRadialGradient(x - rx * 0.3, y - ry * 0.3, rx * 0.1, x, y, rx);
  iris.addColorStop(0, '#fff2b0');
  iris.addColorStop(0.5, '#e0b040');
  iris.addColorStop(1, '#8a5a18');
  g.beginPath();
  g.ellipse(x, y, rx, ry * (1 - lid * 0.95), 0, 0, Math.PI * 2);
  g.fillStyle = iris;
  g.fill();
  if (lid < 0.7) {
    g.beginPath();
    g.ellipse(x + lookX * rx * 0.25, y, rx * 0.62, ry * 0.16 * (1 - lid), 0, 0, Math.PI * 2);
    g.fillStyle = '#0a0503';
    g.fill();
    g.beginPath();
    g.arc(x - rx * 0.35, y - ry * 0.4, rx * 0.12, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255,255,255,0.7)';
    g.fill();
  }
}

function drawOctopus(g: CanvasRenderingContext2D, skin: CanvasPattern, h: number, cx: number, cy: number, t: number): void {
  const armLen = ARM_LENGTH * h;
  const baseW = ARM_BASE_WIDTH * h;
  for (let i = 0; i < ARMS; i++) {
    const f = i / (ARMS - 1);
    const angle = Math.PI * (0.05 + 0.9 * f) + (i % 2 ? 0.08 : -0.08);
    const bx = cx + Math.cos(angle) * MANTLE.rx * h * 0.75;
    const by = cy + MANTLE.ry * h * 0.55 + Math.sin(angle) * MANTLE.ry * h * 0.25;
    const curl = f < 0.5 ? 1.4 : -1.4;
    drawArm(g, skin, bx, by, angle, armLen * (0.8 + 0.25 * Math.sin(i * 2.3)), baseW, t, i * 1.7, curl, i % 3 !== 1);
  }
  g.beginPath();
  const steps = 48;
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const wob = 1 + MANTLE.wobble * Math.sin(a * 3 + t * 0.0009) + 0.02 * Math.sin(t * 0.0013);
    const x = cx + Math.cos(a) * MANTLE.rx * h * wob;
    const y = cy + Math.sin(a) * MANTLE.ry * h * wob * (Math.sin(a) < 0 ? 1.15 : 0.85);
    if (i === 0) g.moveTo(x, y);
    else g.lineTo(x, y);
  }
  g.closePath();
  g.fillStyle = skin;
  g.fill();
  const sheen = g.createRadialGradient(cx - MANTLE.rx * h * 0.35, cy - MANTLE.ry * h * 0.55, 0, cx, cy, MANTLE.ry * h * 1.2);
  sheen.addColorStop(0, 'rgba(255,230,200,0.2)');
  sheen.addColorStop(0.35, 'rgba(255,220,190,0.08)');
  sheen.addColorStop(1, 'rgba(20,8,2,0.45)');
  g.fillStyle = sheen;
  g.fill();
  const lookX = Math.sin(t * 0.0004);
  drawEye(g, cx + EYE.dx * h, cy + EYE.dy * h, EYE.rx * h, EYE.ry * h, t, lookX);
  drawEye(g, cx + EYE_RIGHT_DX * h, cy + EYE.dy * h, EYE.rx * h * 0.9, EYE.ry * h * 0.9, t + 90, lookX);
}

function drawPlanetGround(g: CanvasRenderingContext2D, skin: CanvasPattern, w: number, h: number, groundY: number, t: number): void {
  const R = w * PLANET_RADIUS_W;
  const cx = w / 2;
  const cy = groundY + R;
  for (let i = 0; i < PLANET_ARMS; i++) {
    const f = (i + 0.5) / PLANET_ARMS;
    const bx = w * (0.04 + f * 0.92);
    const by = groundY + h * 0.06;
    const up = -Math.PI / 2 + (f - 0.5) * 0.9;
    drawArm(g, skin, bx, by, up, h * PLANET_ARM_LEN * (0.75 + 0.4 * Math.sin(i * 1.9)), h * 0.03, t * 0.8, i * 2.1, f < 0.5 ? -2.4 : 2.4, true);
  }
  g.beginPath();
  g.arc(cx, cy, R, 0, Math.PI * 2);
  g.fillStyle = skin;
  g.fill();
  g.fillStyle = 'rgba(70,30,90,0.32)';
  g.fill();
  const rim = g.createLinearGradient(0, groundY - 2, 0, groundY + h * 0.08);
  rim.addColorStop(0, 'rgba(255,210,170,0.55)');
  rim.addColorStop(1, 'rgba(255,210,170,0)');
  g.fillStyle = rim;
  g.fill();
  const since = t % PLANET_EYE_EVERY_MS;
  const open = since < PLANET_EYE_OPEN_MS ? Math.sin((since / PLANET_EYE_OPEN_MS) * Math.PI) : 0;
  const ex = w * 0.62;
  const ey = groundY + (h - groundY) * 0.45;
  const erx = h * 0.07;
  g.beginPath();
  g.ellipse(ex, ey, erx * 1.3, erx * 0.5, 0, 0, Math.PI * 2);
  g.fillStyle = 'rgba(40,18,10,0.6)';
  g.fill();
  if (open > 0.02) drawEye(g, ex, ey, erx, erx * 0.32 * open, t + BLINK_MS * 2, Math.sin(t * 0.0007));
  g.beginPath();
  g.moveTo(ex - erx * 1.25, ey);
  g.quadraticCurveTo(ex, ey - erx * 0.5 * (1 - open), ex + erx * 1.25, ey);
  g.strokeStyle = SKIN_DARK;
  g.lineWidth = 2;
  g.stroke();
}

export function OctopusWorld({ groundFrac, farness, onMoment }: OctopusWorldProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const portsRef = useRef({ farness, onMoment, groundFrac });
  portsRef.current = { farness, onMoment, groundFrac };

  useEffect(() => {
    const canvas = canvasRef.current;
    const g = canvas?.getContext('2d');
    if (!canvas || !g) return;
    const tex = makeSkin();
    const skin = g.createPattern(tex, 'repeat');
    if (!skin) return;
    skin.setTransform(new DOMMatrix().scale(SKIN_BUMP_SCALE));
    const stars = makeStars();
    const ants = makeAnts();
    const reveal = { p: 0, revealed: false, arrived: false };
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
      const far = Math.max(0, Math.min(1, ports.farness()));
      if (t < WORMHOLE_MS) {
        drawWormhole(g, w, h, t);
        if (t < WORMHOLE_MS - WORMHOLE_FADE_MS) return;
        g.globalAlpha = (t - (WORMHOLE_MS - WORMHOLE_FADE_MS)) / WORMHOLE_FADE_MS;
      } else if (!reveal.arrived) {
        reveal.arrived = true;
        ports.onMoment('arrive');
      }
      if (t >= WORMHOLE_MS) {
        const moment = revealStep(reveal, dt, far);
        if (moment) ports.onMoment(moment);
      }
      const cam = cameraAt(reveal.p, far);
      const drift = Math.sin((t / OCTO_DRIFT_MS) * Math.PI * 2) * OCTO_DRIFT_X * w;
      const ocx = OCTO_CENTER.x * w + drift;
      const ocy = OCTO_CENTER.y * h;
      const fx = ocx + cam.focus.x * h;
      const fy = ocy + cam.focus.y * h;
      const farZoom = 1 + (cam.zoom - 1) * FAR_LAYER_ZOOM;
      g.save();
      g.translate(w / 2, h * OCTO_CENTER.y);
      g.scale(farZoom, farZoom);
      g.translate(-w / 2, -h * OCTO_CENTER.y);
      drawSky(g, w, h, stars, t);
      for (const hole of HOLES) drawHole(g, hole, w, h, ants, t);
      drawPlanets(g, w, h, t);
      g.restore();
      g.save();
      g.translate(w / 2, h * OCTO_CENTER.y);
      g.scale(cam.zoom, cam.zoom);
      g.translate(-fx, -fy);
      drawOctopus(g, skin, h, ocx, ocy, t);
      g.restore();
      skin.setTransform(new DOMMatrix().scale(GROUND_BUMP_SCALE));
      drawPlanetGround(g, skin, w, h, h * ports.groundFrac, t);
      skin.setTransform(new DOMMatrix().scale(SKIN_BUMP_SCALE));
      g.globalAlpha = 1;
    };
    raf = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return <canvas ref={canvasRef} data-testid="octopus-world" className="pointer-events-none absolute inset-0 h-full w-full animate-[octoIn_700ms_ease-out]" />;
}
