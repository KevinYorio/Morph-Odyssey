import { describe, expect, it } from 'vitest';
import { WORLD_01_LEVELS } from '../../src/levels/world01';
import { LevelSimulation } from '../../src/simulation/levelSimulation';
import { ensureRapier, FIXED_DT } from '../../src/simulation/levelSimulation';

describe('costo de física base (headless)', () => {
  it('avanza 60 segundos simulados con nivel denso sin tiempo de render', async () => {
    await ensureRapier();
    const simulation = await LevelSimulation.create(WORLD_01_LEVELS[2]!);
    const start = performance.now();
    try {
      for (let i = 0; i < 60 * 120; i += 1) simulation.step({ moveX: 0.2, springHeld: i % 140 < 40, springReleased: i % 140 === 40 }, FIXED_DT);
    } finally {
      simulation.dispose();
    }
    const wallMs = performance.now() - start;
    const ratio = 60_000 / wallMs;
    expect(Number.isFinite(ratio)).toBe(true);
    expect(wallMs).toBeLessThan(60_000);
  });
});
