import { expect, test } from '@playwright/test';

test('opens the illustrated expedition, level map and first playable scene', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('/');
  const portrait = page.locator('.expedition-portrait');
  await expect(portrait).toBeVisible();
  await expect.poll(() => portrait.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(500);
  await page.screenshot({ path: 'test-results/expedition-cover.png' });
  await page.getByRole('button', { name: 'Elegir nivel' }).click();
  await expect(page.getByRole('heading', { name: 'Mapa de mundos' })).toBeInViewport();
  await page.screenshot({ path: 'test-results/expedition-map.png' });
  await page.getByRole('button', { name: '1. Primer brote' }).click();
  await expect(page.locator('#backdrop')).toHaveAttribute('data-biome', 'bio-forest');
  await expect(page.locator('.countdown')).toHaveCount(0);
  await page.screenshot({ path: 'test-results/expedition-forest.png' });
  await page.keyboard.press('Space');
  await page.waitForTimeout(460);
  await page.evaluate(() => {
    const strip = document.querySelector('.form-selector')!;
    const observer = new MutationObserver(() => {
      if (strip.getAttribute('data-morphing') === 'true') strip.setAttribute('data-observed-morph', 'true');
    });
    observer.observe(strip, { attributes: true, attributeFilter: ['data-morphing'] });
  });
  await expect(page.getByRole('button', { name: 'Forma anterior · Resorte · Q' })).toBeVisible();
  await page.getByRole('button', { name: 'Forma siguiente · Resorte · E' }).click();
  await expect(page.getByText('Forma: Resorte')).toBeVisible();
  await expect(page.locator('.form-selector')).toHaveAttribute('data-observed-morph', 'true');
  await expect(page.getByLabel('Impulso cargado')).toBeVisible();
  await page.screenshot({ path: 'test-results/expedition-spring.png' });
  const victory = page.getByRole('heading', { name: '¡Meta alcanzada!' });
  await page.keyboard.down('ArrowRight');
  try {
    for (let attempt = 0; attempt < 5 && !await victory.isVisible(); attempt++) {
      await page.keyboard.down('Space');
      await page.waitForTimeout(1_050);
      await page.keyboard.up('Space');
      await page.waitForTimeout(1_450);
    }
  } finally {
    await page.keyboard.up('ArrowRight');
  }
  await expect(victory).toBeVisible();
  expect(errors).toEqual([]);
});

test('loads twenty complete local recordings with distinct stereo mixes', async ({ page }) => {
  await page.goto('/');
  const results = await page.evaluate(async () => {
    const { scoreUrl } = await import('/src/audio/score.ts' as string) as typeof import('../../src/audio/score');
    const context = new AudioContext({ sampleRate: 16_000 });
    const worlds = ['menu', ...Array.from({ length: 19 }, (_, index) => 'w' + String(index + 1).padStart(2, '0'))];
    const mixes = [];
    try {
      for (const world of worlds) {
        const address = scoreUrl(world);
        if (!address || new URL(address, location.href).origin !== location.origin) throw new Error('Non-local score: ' + world);
        const response = await fetch(address);
        if (!response.ok) throw new Error('Missing score: ' + world);
        const recording = await context.decodeAudioData(await response.arrayBuffer());
        const left = recording.getChannelData(0), right = recording.getChannelData(1);
        let peak = 0, side = 0, energy = 0;
        const fingerprint = new Array<number>(16).fill(0);
        for (let i = 0; i < recording.length; i += 4) {
          const l = left[i]!, r = right[i]!;
          peak = Math.max(peak, Math.abs(l), Math.abs(r));
          side += (l - r) ** 2;
          energy += l ** 2 + r ** 2;
          const bucket = Math.min(15, Math.floor(i * 16 / recording.length));
          fingerprint[bucket] = fingerprint[bucket]! + l ** 2 + r ** 2;
        }
        mixes.push({ world, peak, duration: recording.duration, stereoRatio: side / energy, fingerprint: fingerprint.map((n) => n.toFixed(2)).join(',') });
      }
      return mixes;
    } finally { await context.close(); }
  });
  for (const cue of results) {
    expect(cue.duration, cue.world).toBeGreaterThan(24);
    expect(cue.peak, cue.world).toBeGreaterThan(.085);
    expect(cue.peak, cue.world).toBeLessThan(.98);
    expect(cue.stereoRatio, cue.world).toBeGreaterThan(.012);
  }
  expect(new Set(results.map((cue) => cue.fingerprint)).size).toBe(20);
});
