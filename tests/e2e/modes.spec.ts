import { expect, test } from '@playwright/test';

test('training and time trial enforce their distinct timer and focus rules', async ({ page }) => {
  test.setTimeout(35_000);
  await page.goto('/');
  await page.locator('[data-mode="training"]').click();
  await page.locator('[data-level="w01-l01"]').click();
  await expect(page.getByLabel('Tiempo de práctica')).toBeVisible();
  await expect(page.locator('.countdown')).toHaveText('3');
  await page.locator('.countdown').waitFor({ state: 'detached', timeout: 6_000 });
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Pausa' })).toBeVisible();
  await page.getByRole('button', { name: 'Continuar' }).click();

  await page.keyboard.press('Escape');
  await page.locator('[data-action="home"]').click();
  await page.locator('[data-mode="timeTrial"]').click();
  await page.locator('[data-level="w01-l01"]').click();
  await expect(page.getByLabel('Tiempo restante')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Pausa' })).toHaveCount(0);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(page.getByRole('heading', { name: 'Intento no válido' })).toBeVisible();
  const persisted = await page.evaluate(() => localStorage.getItem('morph-odyssey.save.v1'));
  expect(persisted).toBeNull();
});

test('infinite mode runs a seeded safe segment and saves a survival record only', async ({ page }) => {
  test.setTimeout(35_000);
  await page.goto('/');
  await page.locator('[data-mode="endless"]').click();
  await page.getByLabel('Semilla infinita').fill('4826');
  await page.getByRole('button', { name: 'Iniciar supervivencia' }).click();
  await expect(page.locator('[data-hud="title"]')).toContainText('Tramo 1');
  await expect(page.getByLabel('Tiempo sobrevivido')).toBeVisible();
  await expect(page.locator('.countdown')).toHaveCount(0, { timeout: 6_000 });
  await page.screenshot({ path: 'test-results/mode-infinite-running.png' });
  await expect(page.getByRole('heading', { name: 'La marea te alcanzó' })).toBeVisible({ timeout: 18_000 });
  const save = await page.evaluate(() => JSON.parse(localStorage.getItem('morph-odyssey.save.v1') ?? '{}') as { completedLevels?: string[]; endlessRecordMs?: number; endlessRecordSeed?: number });
  expect(save.completedLevels).toEqual([]);
  expect(save.endlessRecordMs).toBeGreaterThan(0);
  expect(save.endlessRecordSeed).toBe(4826);
});
