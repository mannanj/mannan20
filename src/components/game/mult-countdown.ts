export interface TimedMult {
  factor: number;
  until: number;
}

export interface Downlevel {
  now: number;
  next: number;
  ms: number;
}

export function nextDownlevel(now: number, base: number, timed: TimedMult[]): Downlevel | null {
  const live = timed.filter((t) => t.until > now && t.factor > 1);
  if (live.length === 0) return null;
  const soonest = live.reduce((a, b) => (b.until < a.until ? b : a));
  const total = live.reduce((m, t) => m * t.factor, base);
  return { now: total, next: total / soonest.factor, ms: soonest.until - now };
}

export function multLabel(m: number): string {
  return `x${Number.isInteger(m) ? m : m.toFixed(1).replace(/\.0$/, '')}`;
}

export function downlevelText(d: Downlevel): string {
  return `${multLabel(d.now)} → ${multLabel(d.next)} ${Math.ceil(d.ms / 1000)}s`;
}
