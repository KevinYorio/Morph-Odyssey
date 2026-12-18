import { expect, test } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

test('world 19 starts Split and displays the focused body controls', async ({ page }) => {
  test.setTimeout(30_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); else if (message.text().startsWith('W19 key:')) console.log(message.text()); });
  await page.goto('/');
  await page.evaluate(() => {
    const key = 'morph-odyssey.save.v1';
    const save = JSON.parse(localStorage.getItem(key) ?? '{}') as { schemaVersion?: number; completedLevels?: string[] };
    save.schemaVersion = 1;
    save.completedLevels = Array.from({ length: 18 }, (_, world) => Array.from({ length: 3 }, (_, stage) => `w${String(world + 1).padStart(2, '0')}-l${String(stage + 1).padStart(2, '0')}`)).flat();
    localStorage.setItem(key, JSON.stringify(save));
  });
  await page.reload();
  const levelButton = page.locator('[data-level="w19-l01"]');
  await expect(levelButton).toBeEnabled();
  await levelButton.click();
  await expect(page.locator('.countdown')).toHaveText('3');
  await expect(page.locator('[data-hud="title"]')).toHaveText('Dos cuerpos, un camino');
  await page.locator('.countdown').waitFor({ state: 'detached', timeout: 12_000 });
  await page.keyboard.press('e');
  await expect(page.locator('[data-hud="form"]')).toContainText('División · Foco 1/2', { timeout: 3_000 });
  await page.keyboard.down('ArrowUp');
  await page.waitForTimeout(100);
  await page.keyboard.up('ArrowUp');
  await expect(page.locator('[data-hud="form"]')).toContainText('División · Foco 2/2', { timeout: 3_000 });
  await mkdir('test-results', { recursive: true });
  await page.screenshot({ path: 'test-results/world19-split-running.png' });
  expect(errors).toEqual([]);
});
