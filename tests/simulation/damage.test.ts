import { describe, expect, it } from 'vitest';
import { CAMPAIGN_LEVELS } from '../../src/levels';
import { WORLD_10_LEVELS } from '../../src/levels/world10';
import { FIXED_DT, LevelSimulation } from '../../src/simulation/levelSimulation';

const idle = { moveX: 0, springHeld: false, springReleased: false };
const safeLevels = CAMPAIGN_LEVELS.filter((level) => Number(level.id.slice(1, 3)) <= 3);

describe('contrato de daño y salud', () => {
  it.each(safeLevels)('$id conserva salud incluso al solapar un peligro mal configurado', async (source) => {
    const level = {
      ...source,
      damageEnabled: false,
      hazards: [{ id: 'test-overlap', x: source.spawn.x, y: source.spawn.y, width: 4, height: 4, kind: 'impact' as const, damage: 100, intervalMs: 100 }],
    };
    const simulation = await LevelSimulation.create(level);
    try {
      for (let tick = 0; tick < 4; tick += 1) simulation.step(idle, FIXED_DT);
      expect(simulation.snapshot().health).toBe(100);
    } finally {
      simulation.dispose();
    }
  });

  it('applies contact damage once, observes immunity, and never regenerates during a level', async () => {
    const simulation = await LevelSimulation.create(WORLD_10_LEVELS[2]!);
    try {
      simulation.playerBody.setTranslation({ x: 12, y: 0.22 }, true);
      simulation.step(idle, FIXED_DT);
      expect(simulation.snapshot().health).toBe(84);

      for (let tick = 0; tick < 30; tick += 1) simulation.step(idle, FIXED_DT);
      expect(simulation.snapshot().health).toBe(84);

      simulation.playerBody.setTranslation({ x: 1, y: 0.38 }, true);
      for (let tick = 0; tick < 120; tick += 1) simulation.step(idle, FIXED_DT);
      expect(simulation.snapshot().health).toBe(84);

      simulation.playerBody.setTranslation({ x: 12, y: 0.22 }, true);
      simulation.step(idle, FIXED_DT);
      expect(simulation.snapshot().health).toBe(68);
    } finally {
      simulation.dispose();
    }
  });
});
