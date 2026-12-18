import { describe, expect, it } from 'vitest';
import { validateLevels } from '../../src/levels';
import { WORLD_10_LEVELS } from '../../src/levels/world10';
import { FIXED_DT, LevelSimulation } from '../../src/simulation/levelSimulation';
import { runGuidedRoute } from '../helpers/routeFixture';

describe('contenido del mundo 10', () => {
  it('declares the glacier campaign with ice bridges that cover every gap', () => {
    expect(WORLD_10_LEVELS.map((level) => level.id)).toEqual(['w10-l01', 'w10-l02', 'w10-l03']);
    expect(WORLD_10_LEVELS[0]!.unlocksForm).toBe('ice');
    expect(WORLD_10_LEVELS.every((level) => level.biome === 'glacier' && level.damageEnabled)).toBe(true);
    expect(validateLevels(WORLD_10_LEVELS)).toEqual([]);
  });

  it('freezes water only as Ice is applied and restores the fall when leaving the form', async () => {
    const simulation = await LevelSimulation.create(WORLD_10_LEVELS[0]!);
    try {
      expect(simulation.snapshot().frozenSurfaces['still-lake']).toBe(false);
      simulation.applyForm('ice');
      expect(simulation.snapshot().frozenSurfaces['still-lake']).toBe(true);
      simulation.applyForm('normal');
      expect(simulation.snapshot().frozenSurfaces['still-lake']).toBe(false);
    } finally {
      simulation.dispose();
    }
  });

  it('preserves downhill momentum across a frozen surface without steering', async () => {
    const simulation = await LevelSimulation.create(WORLD_10_LEVELS[0]!);
    try {
      simulation.applyForm('ice');
      simulation.playerBody.setTranslation({ x: 9.2, y: 0.49 }, true);
      simulation.playerBody.setLinvel({ x: 4.8, y: 0 }, true);
      let state = simulation.snapshot();
      for (let i = 0; i < 60; i += 1) state = simulation.step({ moveX: 0, springHeld: false, springReleased: false }, FIXED_DT);
      expect(state.vx).toBeGreaterThan(3.5);
    } finally {
      simulation.dispose();
    }
  });

  it('liquid crosses meltwater without taking water damage', async () => {
    const level = WORLD_10_LEVELS[2]!;
    const simulation = await LevelSimulation.create(level);
    try {
      simulation.applyForm('liquid');
      simulation.playerBody.setTranslation({ x: 12, y: 0.22 }, true);
      simulation.step({ moveX: 0, springHeld: false, springReleased: false }, FIXED_DT);
      expect(simulation.snapshot().health).toBe(100);
      simulation.applyForm('normal');
      simulation.step({ moveX: 0, springHeld: false, springReleased: false }, FIXED_DT);
      expect(simulation.snapshot().health).toBe(84);
    } finally {
      simulation.dispose();
    }
  });

  it.each(WORLD_10_LEVELS)('$id: guided route crosses the hazards and reaches S+', async (level) => {
    const result = await runGuidedRoute(level);
    for (const form of level.allowedForms.filter((form) => form !== 'normal')) expect(result.requiredFormsUsed, JSON.stringify(result)).toContain(form);
    expect(result.phase, JSON.stringify(result)).toBe('won');
    expect(result.elapsedMs).toBeLessThanOrEqual(level.timeLimitMs);
    expect(result.rank, JSON.stringify(result)).toBe('S+');
    for (const surface of level.wetSurfaces ?? []) expect(result.obstaclesPassed, JSON.stringify(result)).toContain(surface.id);
  });
});
