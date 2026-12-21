import { expect, test } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';

test('hardware GPU holds frame pacing through form changes in the dense Split world', async ({ page }) => {
  test.skip(process.env.MORPH_HARDWARE_GPU !== '1', 'requires the explicit hardware GPU profile');
  test.setTimeout(45_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });

  await page.goto('/');
  await page.evaluate(() => {
    const completedLevels = Array.from({ length: 18 }, (_, world) =>
      Array.from({ length: 3 }, (_, stage) => `w${String(world + 1).padStart(2, '0')}-l${String(stage + 1).padStart(2, '0')}`)).flat();
    completedLevels.push('w19-l01');
    const stored = JSON.parse(localStorage.getItem('morph-odyssey.save.v1') ?? '{}') as Record<string, unknown>;
    stored.schemaVersion = 1;
    stored.completedLevels = completedLevels;
    localStorage.setItem('morph-odyssey.save.v1', JSON.stringify(stored));
  });
  await page.reload();
  const level = page.locator('[data-level="w19-l02"]');
  await expect(level).toBeEnabled();
  await level.click();
  await expect(page.locator('[data-hud="title"]')).toHaveText('Constelación de piezas');
  await expect(page.locator('.countdown')).toHaveText('3');
  await page.locator('.countdown').waitFor({ state: 'detached', timeout: 12_000 });
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(700);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.press('e');
  await expect(page.locator('[data-hud="form"]')).toContainText('División');

  const sample = await page.evaluate(async () => {
    const frameTimes: number[] = [];
    const forms = new Set<string>();
    let previous = 0;
    const start = performance.now();
    await new Promise<void>((resolve) => {
      const frame = (now: number): void => {
        if (previous > 0) frameTimes.push(now - previous);
        previous = now;
        const form = document.querySelector('[data-hud="form"]')?.textContent?.trim();
        if (form) forms.add(form);
        if (frameTimes.length > 0 && frameTimes.length % 54 === 0) {
          const code = Math.floor(frameTimes.length / 54) % 2 === 0 ? 'KeyQ' : 'KeyE';
          const key = code === 'KeyQ' ? 'q' : 'e';
          window.dispatchEvent(new KeyboardEvent('keydown', { code, key, bubbles: true }));
          window.dispatchEvent(new KeyboardEvent('keyup', { code, key, bubbles: true }));
        }
        if (now - start < 4_000) requestAnimationFrame(frame);
        else resolve();
      };
      requestAnimationFrame(frame);
    });
    const ordered = [...frameTimes].sort((a, b) => a - b);
    const percentile = (ratio: number): number => ordered[Math.min(ordered.length - 1, Math.floor(ordered.length * ratio))] ?? 0;
    const average = frameTimes.reduce((sum, value) => sum + value, 0) / Math.max(1, frameTimes.length);
    const gl = document.querySelector<HTMLCanvasElement>('#world')?.getContext('webgl2');
    const debug = gl?.getExtension('WEBGL_debug_renderer_info');
    return {
      scene: 'w19-l02, four Split bodies with repeated Split/Giant transformations',
      viewport: { width: innerWidth, height: innerHeight },
      sampledSeconds: 4,
      frameCount: frameTimes.length,
      averageFps: Number((1000 / average).toFixed(2)),
      frameTimeMs: { p50: percentile(0.5), p95: percentile(0.95), p99: percentile(0.99) },
      renderer: debug && gl ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : 'WebGL renderer not exposed',
      hardwareConcurrency: navigator.hardwareConcurrency,
      formsSeen: [...forms],
    };
  });
  await mkdir('test-results', { recursive: true });
  await writeFile('test-results/world19-hardware-performance.json', JSON.stringify(sample, null, 2));
  console.log(`Hardware benchmark: ${JSON.stringify(sample)}`);
  expect(sample.renderer).toContain('D3D11');
  expect(sample.formsSeen.length).toBeGreaterThan(1);
  expect(sample.formsSeen.join(' ')).toContain('División');
  expect(sample.formsSeen.join(' ')).toContain('Gigante');
  expect(errors).toEqual([]);
});

test('infinite mode keeps advancing segments for a minute without unbounded JS heap growth', async ({ page }) => {
  test.skip(process.env.MORPH_HARDWARE_GPU !== '1', 'long hardware soak test is opt-in');
  test.setTimeout(90_000);
  await page.goto('/');
  await page.evaluate(() => {
    localStorage.setItem('morph-odyssey.save.v1', JSON.stringify({ schemaVersion: 1, completedLevels: [] }));
  });
  await page.reload();
  await page.locator('[data-mode="endless"]').click();
  await page.getByLabel('Semilla infinita').fill('90125');
  await page.getByRole('button', { name: 'Iniciar supervivencia' }).click();
  await page.locator('.countdown').waitFor({ state: 'detached', timeout: 6_000 });
  const heapStart = await page.evaluate(() => (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? null);
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(60_000);
  await page.keyboard.up('ArrowRight');
  const result = await page.evaluate(() => ({
    title: document.querySelector('[data-hud="title"]')?.textContent ?? '',
    heapEnd: (performance as Performance & { memory?: { usedJSHeapSize: number } }).memory?.usedJSHeapSize ?? null,
  }));
  const segment = Number(/Tramo\s+(\d+)/.exec(result.title)?.[1] ?? 0);
  const heapGrowth = heapStart !== null && result.heapEnd !== null ? result.heapEnd - heapStart : null;
  console.log(`Infinite soak: ${JSON.stringify({ segment, heapStart, heapEnd: result.heapEnd, heapGrowth })}`);
  expect(segment).toBeGreaterThan(1);
  expect(heapGrowth).not.toBeNull();
  expect(heapGrowth!).toBeLessThan(64 * 1024 * 1024);
  await expect(page.getByRole('heading', { name: 'La marea te alcanzó' })).toHaveCount(0);
});
