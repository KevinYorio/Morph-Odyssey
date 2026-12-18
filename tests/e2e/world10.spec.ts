import { expect, test } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

test('world 10 freezes the lake bridge in the browser', async ({ page }) => {
  test.setTimeout(30_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
  await page.goto('/');
  await page.evaluate(() => {
    const key = 'morph-odyssey.save.v1';
    const save = JSON.parse(localStorage.getItem(key) ?? '{}') as { schemaVersion?: number; completedLevels?: string[] };
    save.schemaVersion = 1;
    save.completedLevels = Array.from({ length: 9 }, (_, world) => Array.from({ length: 3 }, (_, stage) => `w${String(world + 1).padStart(2, '0')}-l${String(stage + 1).padStart(2, '0')}`)).flat();
    localStorage.setItem(key, JSON.stringify(save));
  });
  await page.reload();
  await page.getByRole('button', { name: '1. Lago inmóvil' }).click();
  await expect(page.locator('.countdown')).toHaveText('3');
  await page.locator('.countdown').waitFor({ state: 'detached', timeout: 12_000 });
  await page.keyboard.press('e');
  await expect(page.locator('[data-hud="form"]')).toHaveText('Forma: Hielo', { timeout: 3_000 });
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(1_000);
  await page.keyboard.up('ArrowRight');
  await mkdir('test-results', { recursive: true });
  await writeFile(join('test-results', 'world10-browser-state.json'), JSON.stringify(await page.evaluate(() => ({
    countdown: document.querySelector('.countdown')?.textContent ?? null,
    form: document.querySelector('[data-hud="form"]')?.textContent ?? null,
    fps: document.querySelector('#interface')?.getAttribute('data-fps') ?? null,
  })), null, 2));
  await page.screenshot({ path: join('test-results', 'world10-ice-running.png') });
  expect(errors).toEqual([]);
});
