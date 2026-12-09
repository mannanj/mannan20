import { test, expect, type Page } from '@playwright/test';
import path from 'node:path';

interface SoundEvent {
  type: 'scream' | 'powerup' | 'crackle' | 'squeak';
  key?: string;
  rate?: number;
  synth?: boolean;
  at: number;
}

interface ChickenState {
  score: number;
  tier: number;
  mercy: number;
  morph: number;
  auraLevel: number;
  rotation: number;
  vx: number;
  vy: number;
  mood: string;
  lightning: { intervalMs: number; color: { r: number; g: number; b: number }; intensity: number } | null;
  arcs: number;
  mode: 'ground' | 'flying';
  feathers: number;
  hyper: 'idle' | 'burst' | 'recover';
  ghosts: number;
  teleportFrames: number;
  squash: number;
  kids: number;
  countdown: number | null;
  portal: 'idle' | 'splat' | 'gone';
  sqmode: 'hug' | 'stomp';
  skin: string;
  scramble: 'idle' | 'running';
  visit: 'idle' | 'seeking' | 'visiting';
  sizeBoost: number;
  bend: number;
}

interface ChickenBridge {
  plays: SoundEvent[];
  state: () => ChickenState;
  boost: (n: number) => void;
  spin: (v: number) => void;
  forceHyper: () => void;
  forceTeleport: (decoys: boolean) => void;
  forceKid: () => void;
  forceCeremony: () => void;
  forcePortal: () => void;
  forceScramble: () => void;
  forceVisit: () => void;
  forceMerge: () => void;
}

const SOUNDS_DIR = path.join(process.cwd(), 'public', 'sounds', 'chicken');
const R2_GLOB = 'https://pub-a7c89d8a6af64fffb3d7f411335c94b2.r2.dev/sounds/chicken/*';

function bridge(page: Page) {
  return {
    state: () =>
      page.evaluate(() =>
        (window as unknown as { __chicken: ChickenBridge }).__chicken.state()
      ),
    plays: () =>
      page.evaluate(() =>
        (window as unknown as { __chicken: ChickenBridge }).__chicken.plays
      ),
    boost: (n: number) =>
      page.evaluate(
        (count) =>
          (window as unknown as { __chicken: ChickenBridge }).__chicken.boost(count),
        n
      ),
    spin: (v: number) =>
      page.evaluate(
        (amount) =>
          (window as unknown as { __chicken: ChickenBridge }).__chicken.spin(amount),
        v
      ),
    ready: () =>
      page.waitForFunction(
        () => (window as unknown as { __chicken?: ChickenBridge }).__chicken !== undefined
      ),
  };
}

async function serveSoundsLocally(page: Page) {
  await page.route(R2_GLOB, (route) => {
    const name = route.request().url().split('/').pop() ?? '';
    return route.fulfill({
      path: path.join(SOUNDS_DIR, path.basename(name)),
      contentType: 'audio/mpeg',
      headers: { 'access-control-allow-origin': '*' },
    });
  });
}

async function gotoGame(page: Page) {
  await serveSoundsLocally(page);
  await page.goto('/game?variant=legacy');
  const loader = page.getByTestId('chicken-loader');
  await expect(loader).toBeVisible();
  await loader.waitFor({ state: 'detached', timeout: 15_000 });
  await bridge(page).ready();
}

test.describe('chicken game', () => {
  test('preloads sounds behind the chicken loading bar', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await serveSoundsLocally(page);
    await page.goto('/game?variant=legacy');
    const loader = page.getByTestId('chicken-loader');
    await expect(loader).toBeVisible();
    await expect(page.getByTestId('chicken-loader-fill')).toBeVisible();
    await loader.waitFor({ state: 'detached', timeout: 15_000 });
    await bridge(page).ready();
    const state = await bridge(page).state();
    expect(state.score).toBe(0);
    expect(state.tier).toBe(0);
    expect(errors).toEqual([]);
  });

  test('clicking the chicken plays a scream at base pitch', async ({ page }) => {
    await gotoGame(page);
    await page.getByTestId('chicken').click({ force: true });
    await expect
      .poll(async () => (await bridge(page).plays()).filter((p) => p.type === 'scream').length)
      .toBeGreaterThan(0);
    const screams = (await bridge(page).plays()).filter((p) => p.type === 'scream');
    expect(screams[0].rate).toBeGreaterThanOrEqual(0.93);
    expect(screams[0].rate).toBeLessThanOrEqual(1.31);
    expect((await bridge(page).state()).score).toBe(1);
  });

  test('one scream sticks per window, then rotates after many clicks', async ({ page }) => {
    await gotoGame(page);
    const b = bridge(page);
    await b.boost(12);
    const early = (await b.plays()).filter((p) => p.type === 'scream');
    expect(early.length).toBe(12);
    expect(new Set(early.map((s) => s.key)).size).toBe(1);
    await b.boost(7);
    await b.boost(30);
    const all = (await b.plays()).filter((p) => p.type === 'scream');
    expect(new Set(all.map((s) => s.key)).size).toBeGreaterThanOrEqual(2);
  });

  test('evolves through stages with power-ups and deeper screams', async ({ page }) => {
    await gotoGame(page);
    const b = bridge(page);

    await b.boost(30);
    const chicken = page.getByTestId('chicken');
    await expect(chicken).toHaveAttribute('data-tier', '1');
    await expect(page.getByTestId('chicken-hair')).toHaveCount(0);
    let powerups = (await b.plays()).filter((p) => p.type === 'powerup');
    expect(powerups.length).toBe(1);
    expect((await b.state()).auraLevel).toBeGreaterThan(0);

    await b.boost(110);
    await expect(chicken).toHaveAttribute('data-tier', '4');
    powerups = (await b.plays()).filter((p) => p.type === 'powerup');
    expect(powerups.length).toBe(4);

    await chicken.click({ force: true });
    await expect
      .poll(async () => (await b.plays()).filter((p) => p.type === 'scream').length)
      .toBeGreaterThan(0);
    const screams = (await b.plays()).filter((p) => p.type === 'scream');
    const last = screams[screams.length - 1];
    expect(last.rate).toBeLessThanOrEqual(0.9);
  });

  test('skin morphs gradually toward the next tier color', async ({ page }) => {
    await gotoGame(page);
    const b = bridge(page);
    const baseFill = await page
      .locator('[data-testid="chicken-svg"] ellipse')
      .first()
      .getAttribute('fill');
    await b.boost(15);
    expect((await b.state()).morph).toBeCloseTo(0.5, 5);
    await expect(page.getByTestId('chicken-svg')).toHaveAttribute('data-morph', '0.50');
    const morphedFill = await page
      .locator('[data-testid="chicken-svg"] ellipse')
      .first()
      .getAttribute('fill');
    expect(morphedFill).not.toBe(baseFill);
    expect(page.getByTestId('chicken-form-label')).toHaveCount(0);
  });

  test('mercy slows an ignored chicken and recovers gently after a hit', async ({ page }) => {
    test.slow();
    await gotoGame(page);
    const b = bridge(page);
    await b.boost(3);
    expect((await b.state()).mercy).toBe(1);
    await page.waitForTimeout(13_500);
    const slowed = (await b.state()).mercy;
    expect(slowed).toBeLessThan(0.6);
    expect(slowed).toBeGreaterThan(0.3);
    await b.boost(1);
    await page.waitForTimeout(400);
    const justAfter = (await b.state()).mercy;
    expect(justAfter).toBeLessThan(0.8);
    expect(justAfter).toBeGreaterThan(slowed - 0.05);
    for (let i = 0; i < 16; i++) {
      await b.boost(1);
      await page.waitForTimeout(500);
    }
    expect((await b.state()).mercy).toBeGreaterThan(0.99);
  });

  test('info icon is gone from the bottom right', async ({ page }) => {
    await gotoGame(page);
    await expect(page.getByTestId('chicken-info-button')).toHaveCount(0);
    await expect(page.getByTestId('chicken-info-panel')).toHaveCount(0);
  });

  test('face turns angry on a hot click streak, then settles back', async ({ page }) => {
    await gotoGame(page);
    const b = bridge(page);
    expect((await b.state()).mood).toBe('calm');
    await b.boost(7);
    await expect.poll(async () => (await b.state()).mood).toMatch(/angry|furious/);
    await expect.poll(async () => (await b.state()).mood, { timeout: 6000 }).toBe('calm');
  });

  test('starts gentle — the chicken floats slowly for an easy game', async ({ page }) => {
    await gotoGame(page);
    const b = bridge(page);
    let maxSpeed = 0;
    for (let i = 0; i < 24; i++) {
      const s = await b.state();
      maxSpeed = Math.max(maxSpeed, Math.hypot(s.vx, s.vy));
      await page.waitForTimeout(50);
    }
    expect(maxSpeed).toBeLessThan(1.0);
  });

  test('flaps harder when its blood is up (emotion-driven flap)', async ({ page }) => {
    await gotoGame(page);
    await bridge(page).ready();
    const flap = await page.evaluate(async () => {
      const w = window as unknown as { __chicken: { boost: (n: number) => void } };
      const el = document.querySelector('[data-testid="chicken"]') as HTMLElement;
      const read = () => parseInt(getComputedStyle(el).getPropertyValue('--flap-ms'), 10);
      w.__chicken.boost(6);
      for (let i = 0; i < 24; i++) await new Promise((r) => requestAnimationFrame(r));
      const hot = read();
      await new Promise((r) => setTimeout(r, 3600));
      const cool = read();
      return { hot, cool };
    });
    expect(flap.hot).toBeGreaterThan(0);
    expect(flap.hot).toBeLessThan(flap.cool);
  });

  test('leaderboard tabs, submission, and cookie-remembered identity', async ({ page }) => {
    const posted: Array<Record<string, unknown>> = [];
    await page.route(/\/api\/game\/leaderboard(\?|$)/, (route) => {
      if (route.request().method() === 'POST') {
        const body = route.request().postDataJSON() as Record<string, unknown>;
        posted.push(body);
        return route.fulfill({
          json: {
            human: [{ name: 'Maximus', score: 412 }],
            agent: [
              { name: String(body.name), score: Number(body.score) },
              { name: 'Clawde', score: 333 },
            ],
          },
        });
      }
      return route.fulfill({
        json: {
          human: [{ name: 'Maximus', score: 412 }],
          agent: [{ name: 'Clawde', score: 333 }],
        },
      });
    });
    await gotoGame(page);
    const link = page.getByTestId('chicken-leaderboard-link');
    const panel = page.getByTestId('chicken-leaderboard-panel');
    await expect(link).toBeVisible();
    await link.click();
    await expect(panel).toHaveAttribute('aria-hidden', 'false');
    await expect(panel).toContainText('Maximus');
    await page.getByTestId('leaderboard-tab-agent').click();
    await expect(panel).toContainText('Clawde');

    await bridge(page).boost(5);
    await page.getByTestId('leaderboard-name-input').fill('Testy');
    await page.getByTestId('leaderboard-agent-checkbox').check();
    await page.getByTestId('leaderboard-submit').click();
    await expect.poll(() => posted.length).toBe(1);
    expect(posted[0]).toEqual({ name: 'Testy', score: 5, kind: 'agent', board: 'v2' });
    await expect(panel).toContainText('Testy');

    const cookies = await page.evaluate(() => document.cookie);
    expect(cookies).toContain('chicken-name=Testy');
    expect(cookies).toContain('chicken-kind=agent');

    await page.goto('/game?variant=legacy');
    await page.getByTestId('chicken-loader').waitFor({ state: 'detached', timeout: 15_000 });
    await page.getByTestId('chicken-leaderboard-link').click();
    await expect(page.getByTestId('leaderboard-name-input')).toHaveValue('Testy');
    await expect(page.getByTestId('leaderboard-agent-checkbox')).toBeChecked();
  });

  test('game survives total sound failure', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.route('**/sounds/chicken/**', (route) => route.fulfill({ status: 404 }));
    await page.route(R2_GLOB, (route) => route.fulfill({ status: 404 }));
    await page.goto('/game?variant=legacy');
    const loader = page.getByTestId('chicken-loader');
    await loader.waitFor({ state: 'detached', timeout: 20_000 });
    await bridge(page).ready();
    await page.getByTestId('chicken').click({ force: true });
    await expect.poll(async () => (await bridge(page).state()).score).toBe(1);
    const screams = (await bridge(page).plays()).filter((p) => p.type === 'scream');
    expect(screams).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('flies upright and rights itself after a spin', async ({ page }) => {
    await gotoGame(page);
    const b = bridge(page);
    await b.boost(1);
    await expect.poll(async () => (await b.state()).mode).toBe('flying');
    expect(Math.abs((await b.state()).rotation)).toBeLessThan(6);

    const peak = await page.evaluate(async () => {
      const w = window as unknown as {
        __chicken: { spin: (v: number) => void; state: () => { rotation: number } };
      };
      w.__chicken.spin(20);
      let max = 0;
      for (let i = 0; i < 40; i++) {
        await new Promise((r) => requestAnimationFrame(r));
        max = Math.max(max, Math.abs(w.__chicken.state().rotation));
      }
      return max;
    });
    expect(peak).toBeGreaterThan(10);

    await expect
      .poll(async () => Math.abs((await b.state()).rotation), { timeout: 4000 })
      .toBeLessThan(5);
  });

  test('wings flap with speed and the sprite faces its travel direction', async ({ page }) => {
    await gotoGame(page);
    const wings = page.getByTestId('chicken-wing');
    await expect(wings).toHaveCount(2);
    await expect(wings.first()).toHaveClass(/chicken-wing-/);

    const facing = page.getByTestId('chicken-facing');
    await expect(facing).toHaveAttribute('data-facing', /^(1|-1)$/);

    const consistent = await page.evaluate(async () => {
      const w = window as unknown as { __chicken: { state: () => { vx: number } } };
      const el = document.querySelector('[data-testid="chicken-facing"]');
      for (let i = 0; i < 120; i++) {
        await new Promise((r) => requestAnimationFrame(r));
        const vx = w.__chicken.state().vx;
        const f = el?.getAttribute('data-facing');
        if (Math.abs(vx) > 0.6 && (vx < 0) !== (f === '-1')) return false;
      }
      return true;
    });
    expect(consistent).toBe(true);

    const flap = await page.evaluate(async () => {
      const w = window as unknown as { __chicken: { boost: (n: number) => void } };
      const el = document.querySelector('[data-testid="chicken"]') as HTMLElement;
      const read = () => getComputedStyle(el).getPropertyValue('--flap-ms').trim();
      const before = read();
      w.__chicken.boost(90);
      for (let i = 0; i < 30; i++) await new Promise((r) => requestAnimationFrame(r));
      return { before, after: read() };
    });
    expect(flap.before).toMatch(/^\d+ms$/);
    expect(flap.after).toMatch(/^\d+ms$/);
    expect(parseInt(flap.after, 10)).toBeLessThan(parseInt(flap.before, 10));
  });

  test('lightning starts late and rare, then ramps blue → red → white', async ({ page }) => {
    await gotoGame(page);
    const b = bridge(page);

    await b.boost(10);
    expect((await b.state()).lightning).toBeNull();

    await b.boost(15);
    const early = (await b.state()).lightning;
    expect(early).not.toBeNull();
    expect(early!.color.b).toBeGreaterThan(early!.color.r);

    await b.boost(85);
    const mid = (await b.state()).lightning;
    expect(mid!.color.r).toBeGreaterThan(mid!.color.b);
    expect(mid!.intervalMs).toBeLessThan(early!.intervalMs);

    await b.boost(35);
    const late = (await b.state()).lightning;
    expect(late!.color.r).toBeGreaterThan(200);
    expect(late!.color.g).toBeGreaterThan(200);
    expect(late!.color.b).toBeGreaterThan(200);
    expect(late!.intervalMs).toBeLessThan(mid!.intervalMs);

    await expect.poll(async () => (await b.state()).arcs, { timeout: 7000 }).toBeGreaterThan(0);
  });

  test('hand-drawn scenery crossfades between landscapes', async ({ page }) => {
    await gotoGame(page);
    await page.waitForFunction(
      () => (window as unknown as { __scenery?: unknown }).__scenery !== undefined
    );
    const layer = page.getByTestId('game-scenery');
    await expect(layer).toBeVisible();
    await expect(page.getByTestId('scenery-slot')).toHaveCount(2);
    expect(await layer.getAttribute('data-scene')).toBe('0');

    await page.evaluate(() =>
      (window as unknown as { __scenery: { advance: () => void } }).__scenery.advance()
    );
    await expect.poll(async () => layer.getAttribute('data-scene')).toBe('1');

    await page.evaluate(() =>
      (window as unknown as { __scenery: { advance: () => void } }).__scenery.advance()
    );
    await expect.poll(async () => layer.getAttribute('data-scene')).toBe('2');
  });

  test('starts grounded and grazing, takes off on the first click', async ({ page }) => {
    await gotoGame(page);
    const b = bridge(page);
    const grounded = await b.state();
    expect(grounded.mode).toBe('ground');
    expect(Math.abs(grounded.vy)).toBeLessThan(0.01);
    await page.getByTestId('chicken').click({ force: true });
    await expect.poll(async () => (await b.state()).mode).toBe('flying');
    expect((await b.state()).score).toBe(1);
  });

  test('clicks shed tier-colored feathers instead of shards', async ({ page }) => {
    await gotoGame(page);
    const b = bridge(page);
    await b.boost(1);
    await expect.poll(async () => (await b.state()).feathers).toBeGreaterThan(0);
  });

  test('clicking squashes the chicken like a rubber toy, then it springs back', async ({ page }) => {
    await gotoGame(page);
    const chicken = page.getByTestId('chicken');
    await chicken.click({ force: true });
    await expect
      .poll(() => chicken.getAttribute('data-squash'), { timeout: 1000 })
      .not.toBe('0');
    await expect
      .poll(() => chicken.getAttribute('data-squash'), { timeout: 3000 })
      .toBe('0');
  });

  test('a fast click streak deepens the squash into a squeak', async ({ page }) => {
    await gotoGame(page);
    const chicken = page.getByTestId('chicken');
    for (let i = 0; i < 4; i++) {
      await chicken.click({ force: true, delay: 10 });
    }
    await expect
      .poll(async () => (await bridge(page).plays()).filter((p) => p.type === 'squeak').length)
      .toBeGreaterThan(0);
  });

  test('hyperspeed burst pays 100 points when caught', async ({ page }) => {
    await gotoGame(page);
    const b = bridge(page);
    await page.evaluate(() =>
      (window as unknown as { __chicken: ChickenBridge }).__chicken.forceHyper()
    );
    await expect.poll(async () => (await b.state()).hyper).toBe('burst');
    await page.getByTestId('chicken').click({ force: true });
    await expect.poll(async () => (await b.state()).score).toBe(100);
    expect((await b.state()).hyper).toBe('recover');
    await expect(page.getByTestId('chicken-bonus-caption')).toContainText('+100');
  });

  test('teleport leaves after-images and a 5-frame decoy bonus window', async ({ page }) => {
    await gotoGame(page);
    const result = await page.evaluate(async () => {
      const w = window as unknown as { __chicken: ChickenBridge };
      w.__chicken.forceTeleport(true);
      const start = performance.now();
      let ghostsSeen = 0;
      while (performance.now() - start < 5000) {
        const st = w.__chicken.state();
        ghostsSeen = Math.max(ghostsSeen, st.ghosts);
        if (st.teleportFrames >= 0 && st.teleportFrames <= 4) {
          const el = document.querySelector('[data-testid="chicken"]') as HTMLElement;
          el.click();
          return { clicked: true, score: w.__chicken.state().score, ghosts: ghostsSeen };
        }
        await new Promise((r) => requestAnimationFrame(r));
      }
      return { clicked: false, score: w.__chicken.state().score, ghosts: ghostsSeen };
    });
    expect(result.clicked).toBe(true);
    expect(result.ghosts).toBeGreaterThan(0);
    expect(result.score).toBe(5);
  });

  test('chicken kids wander the landscape and bolt when clicked', async ({ page }) => {
    await gotoGame(page);
    await page.evaluate(() =>
      (window as unknown as { __chicken: ChickenBridge }).__chicken.forceKid()
    );
    const kid = page.getByTestId('chicken-kid');
    await expect(kid).toHaveCount(1);
    await kid.click({ force: true });
    await expect(kid).toHaveCount(0, { timeout: 12_000 });
  });

  test('evolving recolors the landscape and swaps the scene', async ({ page }) => {
    await gotoGame(page);
    const layer = page.getByTestId('game-scenery');
    expect(await layer.getAttribute('data-tier')).toBe('0');
    expect(await layer.getAttribute('data-scene')).toBe('0');
    await bridge(page).boost(30);
    await expect.poll(() => layer.getAttribute('data-tier')).toBe('1');
    await expect.poll(() => layer.getAttribute('data-scene')).toBe('1');
  });

  test('late stages fly markedly faster than the first flight', async ({ page }) => {
    await gotoGame(page);
    const b = bridge(page);
    await b.boost(1);
    let slowMax = 0;
    for (let i = 0; i < 12; i++) {
      const s = await b.state();
      slowMax = Math.max(slowMax, Math.hypot(s.vx, s.vy));
      await page.waitForTimeout(50);
    }
    expect(slowMax).toBeLessThan(0.3);
    await b.boost(139);
    await expect
      .poll(
        async () => {
          const s = await b.state();
          return Math.hypot(s.vx, s.vy);
        },
        { timeout: 4000 }
      )
      .toBeGreaterThan(0.3);
  });

  test('the title is gone and the label says squeeze', async ({ page }) => {
    await gotoGame(page);
    await expect(page.getByText('Squeeze the chicken')).toBeVisible();
    await expect(page.locator('span', { hasText: 'Floating Chicken Game' })).toHaveCount(0);
    await expect(page.getByText('Floating Chicken Game')).not.toBeVisible();
  });

  test('clicks squeeze the belly hug-style by default', async ({ page }) => {
    await gotoGame(page);
    const rubber = page.locator('[data-testid="chicken"] .chicken-rubber');
    await expect(rubber).toHaveAttribute('data-sqmode', 'hug');
    const chicken = page.getByTestId('chicken');
    for (let i = 0; i < 12; i++) {
      await chicken.click({ force: true, delay: 5 });
    }
    await expect(rubber).toHaveAttribute('data-sqmode', /^(hug|stomp)$/);
    await expect.poll(async () => (await bridge(page).state()).sqmode).toBe('hug');
  });

  test('hot-streak ceremony counts down at the cursor, then mega-squeezes', async ({ page }) => {
    test.slow();
    await gotoGame(page);
    await page.evaluate(() =>
      (window as unknown as { __chicken: ChickenBridge }).__chicken.forceCeremony()
    );
    const countdown = page.getByTestId('chicken-countdown');
    await expect(countdown).toBeVisible();
    await expect(countdown).toHaveText(/[1-5]s…/);
    const rubber = page.locator('[data-testid="chicken"] .chicken-rubber');
    await expect
      .poll(() => rubber.getAttribute('class'), { timeout: 8000 })
      .toContain('chicken-mega-squeeze');
    await expect(countdown).toHaveCount(0);
    await expect
      .poll(() => rubber.getAttribute('class'), { timeout: 4000 })
      .not.toContain('chicken-mega-squeeze');
    expect((await bridge(page).state()).countdown).toBeNull();
  });

  test('portal splat goops the chicken into a wall and out another side', async ({ page }) => {
    await gotoGame(page);
    const b = bridge(page);
    await page.evaluate(() =>
      (window as unknown as { __chicken: ChickenBridge }).__chicken.forcePortal()
    );
    await expect.poll(async () => (await b.state()).portal).toBe('splat');
    const rubber = page.locator('[data-testid="chicken"] .chicken-rubber');
    await expect(rubber).toHaveAttribute('data-splat', /^(left|right|top|bottom)$/);
    await page.waitForTimeout(2500);
    expect((await b.state()).portal).toBe('splat');
    await expect.poll(async () => (await b.state()).portal, { timeout: 6500 }).toBe('idle');
    await expect(rubber).not.toHaveAttribute('data-splat', /.+/);
    const visible = await page
      .getByTestId('chicken')
      .evaluate((el) => (el as HTMLElement).style.opacity);
    expect(visible).toBe('1');
  });

  test('skins picker applies a skin and remembers it across visits', async ({ page }) => {
    await gotoGame(page);
    const mainChicken = page.locator('[data-testid="chicken"] [data-testid="chicken-svg"]');
    await expect(mainChicken).toHaveAttribute('data-skin', 'classic');
    await page.getByTestId('chicken-skins-toggle').click();
    await expect(page.getByTestId('chicken-skins-panel')).toBeVisible();
    await page.getByTestId('chicken-skin-void').click();
    await expect(mainChicken).toHaveAttribute('data-skin', 'void');
    await expect(page.getByTestId('chicken-skins-panel')).toHaveCount(0);
    expect((await bridge(page).state()).skin).toBe('void');

    await gotoGame(page);
    await expect(
      page.locator('[data-testid="chicken"] [data-testid="chicken-svg"]')
    ).toHaveAttribute('data-skin', 'void');
  });

  test('several chicken kids can roam at the same time', async ({ page }) => {
    await gotoGame(page);
    await page.evaluate(() => {
      const w = window as unknown as { __chicken: ChickenBridge };
      w.__chicken.forceKid();
      w.__chicken.forceKid();
      w.__chicken.forceKid();
    });
    await expect(page.getByTestId('chicken-kid')).toHaveCount(3);
  });

  test('a rainbow iridescent form awaits past the golden god', async ({ page }) => {
    await gotoGame(page);
    const b = bridge(page);
    await b.boost(190);
    const chicken = page.getByTestId('chicken');
    await expect(chicken).toHaveAttribute('data-tier', '5');
    await expect(
      page.locator('[data-testid="chicken"] [data-testid="chicken-svg"]')
    ).toHaveAttribute('data-hair', 'rainbow');
    const powerups = (await b.plays()).filter((p) => p.type === 'powerup');
    expect(powerups.length).toBe(5);
  });

  test('scramble makes the chicken dart frantically in place, then settle', async ({ page }) => {
    await gotoGame(page);
    const b = bridge(page);
    const result = await page.evaluate(async () => {
      const w = window as unknown as { __chicken: ChickenBridge };
      const el = document.querySelector('[data-testid="chicken"]') as HTMLElement;
      const read = () => {
        const m = new DOMMatrixReadOnly(getComputedStyle(el).transform);
        return { x: m.m41, y: m.m42 };
      };
      w.__chicken.forceScramble();
      const start = read();
      let maxDist = 0;
      let moves = 0;
      let prev = start;
      for (let i = 0; i < 60; i++) {
        await new Promise((r) => requestAnimationFrame(r));
        const cur = read();
        maxDist = Math.max(maxDist, Math.hypot(cur.x - start.x, cur.y - start.y));
        if (Math.hypot(cur.x - prev.x, cur.y - prev.y) > 1.5) moves++;
        prev = cur;
      }
      return { maxDist, moves, phase: w.__chicken.state().scramble };
    });
    expect(result.phase).toBe('running');
    expect(result.moves).toBeGreaterThan(10);
    expect(result.maxDist).toBeLessThan(220);
    await expect.poll(async () => (await b.state()).scramble, { timeout: 3000 }).toBe('idle');
  });

  test('a kid can run into the chicken and merge, bulking it up briefly', async ({ page }) => {
    await gotoGame(page);
    const b = bridge(page);
    await page.evaluate(() => {
      const w = window as unknown as { __chicken: ChickenBridge };
      w.__chicken.forceKid();
      w.__chicken.forceMerge();
    });
    await expect(page.getByTestId('chicken-kid')).toHaveCount(0, { timeout: 12_000 });
    const boosted = (await b.state()).sizeBoost;
    expect(boosted).toBeGreaterThan(0);
    await page.waitForTimeout(2500);
    const later = (await b.state()).sizeBoost;
    expect(later).toBeLessThan(boosted);
  });

  test('an idle-hearted chicken flies down to visit its kid', async ({ page }) => {
    test.slow();
    await gotoGame(page);
    const b = bridge(page);
    await b.boost(1);
    await page.evaluate(() => {
      const w = window as unknown as { __chicken: ChickenBridge };
      w.__chicken.forceKid();
      w.__chicken.forceVisit();
    });
    await expect.poll(async () => (await b.state()).visit, { timeout: 20_000 }).toBe('visiting');
    expect((await b.state()).mode).toBe('ground');
  });

  test('the cursor is a hand over the game stage', async ({ page }) => {
    await gotoGame(page);
    const cursor = await page
      .getByTestId('chicken-stage')
      .evaluate((el) => getComputedStyle(el).cursor);
    expect(cursor).toContain('url(');
    expect(cursor).toContain('svg');
  });

  test('grazing bends from the waist with feet planted, not a lean', async ({ page }) => {
    test.slow();
    await gotoGame(page);
    const b = bridge(page);
    expect((await b.state()).mode).toBe('ground');
    await expect.poll(async () => (await b.state()).bend, { timeout: 16_000 }).toBeGreaterThan(40);
    const bent = await b.state();
    expect(Math.abs(bent.rotation)).toBeLessThan(12);
    expect(bent.mode).toBe('ground');
    await expect.poll(async () => (await b.state()).bend, { timeout: 12_000 }).toBeLessThan(10);
  });

  test('leaderboard toggle sits bottom-center with a caret that flips open', async ({ page }) => {
    await page.route(/\/api\/game\/leaderboard(\?|$)/, (route) =>
      route.fulfill({ json: { human: [], agent: [] } })
    );
    await gotoGame(page);
    const link = page.getByTestId('chicken-leaderboard-link');
    const caret = page.getByTestId('leaderboard-caret');
    await expect(caret).toBeVisible();
    const box = await link.boundingBox();
    expect(box).not.toBeNull();
    const viewport = page.viewportSize();
    expect(Math.abs(box!.x + box!.width / 2 - viewport!.width / 2)).toBeLessThan(80);
    await expect(link).toHaveAttribute('aria-expanded', 'false');
    await expect(caret).not.toHaveClass(/rotate-180/);
    await link.click();
    await expect(link).toHaveAttribute('aria-expanded', 'true');
    await expect(caret).toHaveClass(/rotate-180/);
    await link.click();
    await expect(link).toHaveAttribute('aria-expanded', 'false');
  });
});
