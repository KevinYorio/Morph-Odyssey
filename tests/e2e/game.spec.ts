import { expect, test } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

test('local campaign controls, settings, pause and forms through Ball work in browser', async ({ page }) => {
  test.setTimeout(110_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Morph Odyssey' })).toBeVisible();
  await expect(page.locator('#world')).toBeVisible();
  await expect(page.getByRole('button', { name: '1. Entre esporas, bloqueado' })).toBeDisabled();

  await page.getByRole('button', { name: 'Opciones' }).click();
  const music = page.getByLabel('Música');
  await music.fill('0.31');
  await page.getByRole('button', { name: 'Forma siguiente: E' }).click();
  await page.keyboard.press('t');
  await expect(page.getByRole('button', { name: 'Forma siguiente: T' })).toBeVisible();
  await page.getByRole('button', { name: 'Volver' }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Opciones' }).click();
  await expect(page.getByLabel('Música')).toHaveValue('0.31');
  await expect(page.getByRole('button', { name: 'Forma siguiente: T' })).toBeVisible();
  await page.getByRole('button', { name: 'Volver' }).click();

  await page.getByRole('button', { name: '1. Primer brote' }).click();
  await expect(page.locator('.countdown')).toHaveText('3');
  await expect(page.getByLabel('Tiempo restante')).toBeVisible();
  await expect(page.getByText('Forma: Natural')).toBeVisible();
  await expect(page.locator('.countdown')).toHaveCount(0, { timeout: 5_000 });
  await page.keyboard.press('t');
  await expect(page.getByText('Forma: Resorte')).toBeVisible({ timeout: 3_000 });

  await expect.poll(() => page.locator('#interface').getAttribute('data-fps')).not.toBeNull();
  const performance = await page.evaluate(async () => {
    const frameTimes: number[] = [];
    let previous = 0;
    const start = window.performance.now();
    await new Promise<void>((resolve) => {
      const sample = (now: number): void => {
        if (previous > 0) frameTimes.push(now - previous);
        previous = now;
        if (now - start < 4_000) requestAnimationFrame(sample);
        else resolve();
      };
      requestAnimationFrame(sample);
    });
    const ordered = [...frameTimes].sort((a, b) => a - b);
    const percentile = (ratio: number): number => ordered[Math.min(ordered.length - 1, Math.floor(ordered.length * ratio))] ?? 0;
    const average = frameTimes.reduce((sum, value) => sum + value, 0) / Math.max(1, frameTimes.length);
    const canvas = document.querySelector<HTMLCanvasElement>('#world');
    const gl = canvas?.getContext('webgl2');
    const debug = gl?.getExtension('WEBGL_debug_renderer_info');
    return {
      sampledSeconds: 4,
      viewport: { width: innerWidth, height: innerHeight },
      frameCount: frameTimes.length,
      averageFps: Number((1000 / average).toFixed(2)),
      frameTimeMs: { p50: percentile(0.5), p95: percentile(0.95), p99: percentile(0.99) },
      renderer: debug && gl ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : 'WebGL renderer not exposed',
      hardwareConcurrency: navigator.hardwareConcurrency,
      userAgent: navigator.userAgent,
      scene: 'Bosque Bio · Primer brote · quieto durante cuenta/juego',
    };
  });
  await mkdir('test-results', { recursive: true });
  await writeFile(join('test-results', 'world01-browser-performance.json'), JSON.stringify(performance, null, 2));
  await page.screenshot({ path: join('test-results', 'world01-running.png') });
  const timeBeforePause = Number(await page.getByLabel('Tiempo restante').textContent());
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Pausa' })).toBeVisible();
  await page.waitForTimeout(350);
  await page.keyboard.press('Escape');
  await expect(page.getByText('Forma: Resorte')).toBeVisible();
  const timeAfterPause = Number(await page.getByLabel('Tiempo restante').textContent());
  expect(Math.abs(timeBeforePause - timeAfterPause)).toBeLessThan(0.1);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Menú principal' }).click();
  await page.evaluate(() => {
    const key = 'morph-odyssey.save.v1';
    const save = JSON.parse(localStorage.getItem(key) ?? '{}') as { completedLevels?: string[] };
    save.completedLevels = ['w01-l01', 'w01-l02', 'w01-l03'];
    localStorage.setItem(key, JSON.stringify(save));
  });
  await page.reload();
  await page.getByRole('button', { name: '1. Entre esporas' }).click();
  await expect(page.locator('.countdown')).toHaveText('3');
  await expect(page.locator('.countdown')).toHaveCount(0, { timeout: 5_000 });
  await page.keyboard.press('t');
  await expect(page.getByText('Forma: Miniatura')).toBeVisible({ timeout: 3_000 });
  await page.evaluate(() => {
    const key = 'morph-odyssey.save.v1';
    const save = JSON.parse(localStorage.getItem(key) ?? '{}') as { completedLevels?: string[] };
    save.completedLevels = [
      'w01-l01', 'w01-l02', 'w01-l03',
      'w02-l01', 'w02-l02', 'w02-l03',
      'w03-l01', 'w03-l02', 'w03-l03',
    ];
    localStorage.setItem(key, JSON.stringify(save));
  });
  await page.reload();
  await page.getByRole('button', { name: '1. Peso antiguo' }).click();
  await expect(page.locator('.countdown')).toHaveText('3');
  await expect(page.getByLabel('Salud')).toHaveAttribute('aria-valuenow', '100');
  await page.locator('.countdown').waitFor({ state: 'detached', timeout: 5_000 });
  await page.keyboard.press('t');
  await expect(page.getByText('Forma: Piedra')).toBeVisible({ timeout: 3_000 });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Pausa' })).toBeVisible();
  await page.locator('[data-action="home"]').click();
  await page.evaluate(() => {
    const key = 'morph-odyssey.save.v1';
    const save = JSON.parse(localStorage.getItem(key) ?? '{}') as { completedLevels?: string[] };
    save.completedLevels = [
      'w01-l01', 'w01-l02', 'w01-l03',
      'w02-l01', 'w02-l02', 'w02-l03',
      'w03-l01', 'w03-l02', 'w03-l03',
      'w04-l01', 'w04-l02', 'w04-l03',
    ];
    localStorage.setItem(key, JSON.stringify(save));
  });
  await page.reload();
  await page.getByRole('button', { name: '1. Agua de esmeralda' }).click();
  await expect(page.locator('.countdown')).toHaveText('3');
  await page.locator('.countdown').waitFor({ state: 'detached', timeout: 5_000 });
  await page.keyboard.press('t');
  await expect(page.locator('[data-hud="form"]')).toContainText('quido', { timeout: 3_000 });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Pausa' })).toBeVisible();
  await page.locator('[data-action="home"]').click();
  await page.evaluate(() => {
    const key = 'morph-odyssey.save.v1';
    const save = JSON.parse(localStorage.getItem(key) ?? '{}') as { completedLevels?: string[] };
    save.completedLevels = [
      'w01-l01', 'w01-l02', 'w01-l03',
      'w02-l01', 'w02-l02', 'w02-l03',
      'w03-l01', 'w03-l02', 'w03-l03',
      'w04-l01', 'w04-l02', 'w04-l03',
      'w05-l01', 'w05-l02', 'w05-l03',
    ];
    localStorage.setItem(key, JSON.stringify(save));
  });
  await page.reload();
  await page.getByRole('button', { name: '1. Primer aliento' }).click();
  await expect(page.locator('.countdown')).toHaveText('3');
  await page.locator('.countdown').waitFor({ state: 'detached', timeout: 5_000 });
  await page.keyboard.press('t');
  await expect(page.locator('[data-hud="form"]')).toHaveText('Forma: Globo', { timeout: 3_000 });
  await page.keyboard.down('d');
  await page.waitForTimeout(2_000);
  await page.keyboard.up('d');
  await page.screenshot({ path: join('test-results', 'world06-balloon-running.png') });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Pausa' })).toBeVisible();
  await page.locator('[data-action="home"]').click();
  await page.evaluate(() => {
    const key = 'morph-odyssey.save.v1';
    const save = JSON.parse(localStorage.getItem(key) ?? '{}') as { completedLevels?: string[] };
    save.completedLevels = Array.from({ length: 6 }, (_, world) => Array.from({ length: 3 }, (_, stage) => `w${String(world + 1).padStart(2, '0')}-l${String(stage + 1).padStart(2, '0')}`)).flat();
    localStorage.setItem(key, JSON.stringify(save));
  });
  await page.reload();
  await page.getByRole('button', { name: '1. Corteza vertical' }).click();
  await expect(page.locator('.countdown')).toHaveText('3');
  await page.locator('.countdown').waitFor({ state: 'detached', timeout: 5_000 });
  await page.keyboard.press('t');
  await expect(page.locator('[data-hud="form"]')).toHaveText('Forma: Garra', { timeout: 3_000 });
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(2_000);
  await page.keyboard.up('ArrowRight');
  await page.keyboard.down('Space');
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(2_000);
  await page.screenshot({ path: join('test-results', 'world07-grip-running.png') });
  await page.keyboard.up('ArrowUp');
  await page.keyboard.up('ArrowRight');
  await page.keyboard.up('Space');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Pausa' })).toBeVisible();
  await page.locator('[data-action="home"]').click();
  await page.evaluate(() => {
    const key = 'morph-odyssey.save.v1';
    const save = JSON.parse(localStorage.getItem(key) ?? '{}') as { completedLevels?: string[] };
    save.completedLevels = Array.from({ length: 7 }, (_, world) => Array.from({ length: 3 }, (_, stage) => `w${String(world + 1).padStart(2, '0')}-l${String(stage + 1).padStart(2, '0')}`)).flat();
    localStorage.setItem(key, JSON.stringify(save));
  });
  await page.reload();
  await page.getByRole('button', { name: '1. Rebote urbano' }).click();
  await expect(page.locator('.countdown')).toHaveText('3');
  await page.locator('.countdown').waitFor({ state: 'detached', timeout: 5_000 });
  await page.keyboard.press('t');
  await expect(page.locator('[data-hud="form"]')).toHaveText('Forma: Goma', { timeout: 3_000 });
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(2_000);
  await page.keyboard.up('ArrowRight');
  await page.screenshot({ path: join('test-results', 'world08-rubber-running.png') });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Pausa' })).toBeVisible();
  await page.locator('[data-action="home"]').click();
  await page.evaluate(() => {
    const key = 'morph-odyssey.save.v1';
    const save = JSON.parse(localStorage.getItem(key) ?? '{}') as { completedLevels?: string[] };
    save.completedLevels = Array.from({ length: 8 }, (_, world) => Array.from({ length: 3 }, (_, stage) => `w${String(world + 1).padStart(2, '0')}-l${String(stage + 1).padStart(2, '0')}`)).flat();
    localStorage.setItem(key, JSON.stringify(save));
  });
  await page.reload();
  await page.getByRole('button', { name: '1. Duna veloz' }).click();
  await expect(page.locator('.countdown')).toHaveText('3');
  await page.locator('.countdown').waitFor({ state: 'detached', timeout: 5_000 });
  await page.keyboard.press('t');
  await expect(page.locator('[data-hud="form"]')).toHaveText('Forma: Bola', { timeout: 3_000 });
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(1_500);
  await page.keyboard.up('ArrowRight');
  await page.screenshot({ path: join('test-results', 'world09-ball-running.png') });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Pausa' })).toBeVisible();
  await page.locator('[data-action="home"]').click();
  await page.evaluate(() => {
    const key = 'morph-odyssey.save.v1';
    const save = JSON.parse(localStorage.getItem(key) ?? '{}') as { completedLevels?: string[] };
    save.completedLevels = Array.from({ length: 9 }, (_, world) => Array.from({ length: 3 }, (_, stage) => `w${String(world + 1).padStart(2, '0')}-l${String(stage + 1).padStart(2, '0')}`)).flat();
    localStorage.setItem(key, JSON.stringify(save));
  });
  await page.reload();
  await page.getByRole('button', { name: '1. Lago inmóvil' }).click();
  await expect(page.locator('.countdown')).toHaveText('3');
  await page.locator('.countdown').waitFor({ state: 'detached', timeout: 12_000 });
  await page.keyboard.press('t');
  await expect(page.locator('[data-hud="form"]')).toHaveText('Forma: Hielo', { timeout: 3_000 });
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(1_000);
  await page.keyboard.up('ArrowRight');
  await page.screenshot({ path: join('test-results', 'world10-ice-running.png') });
  expect(errors).toEqual([]);
});
