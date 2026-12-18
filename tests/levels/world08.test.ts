import { describe, expect, it } from 'vitest';
import { validateLevels } from '../../src/levels';
import { WORLD_08_LEVELS } from '../../src/levels/world08';
import { FIXED_DT, LevelSimulation } from '../../src/simulation/levelSimulation';
import { runGuidedRoute } from '../helpers/routeFixture';

describe('contenido del mundo 8', () => {
  it('declares the neon city, three routes and visibly elastic surfaces', () => {
    expect(WORLD_08_LEVELS.map((level) => level.id)).toEqual(['w08-l01', 'w08-l02', 'w08-l03']);
    expect(WORLD_08_LEVELS[0]!.unlocksForm).toBe('rubber');
    expect(WORLD_08_LEVELS.every((level) => level.biome === 'neon-city' && level.damageEnabled)).toBe(true);
    expect(WORLD_08_LEVELS.flatMap((level) => level.platforms).filter((platform) => platform.elastic).length).toBeGreaterThanOrEqual(5);
    expect(validateLevels(WORLD_08_LEVELS)).toEqual([]);
  });

  it('automatically rebounds from an elastic pad and retains horizontal impulse', async () => {
    const simulation = await LevelSimulation.create(WORLD_08_LEVELS[0]!);
    try {
      simulation.applyForm('rubber');
      simulation.playerBody.setTranslation({ x: 3.5, y: 3.2 }, true);
      simulation.playerBody.setLinvel({ x: 3.2, y: -2 }, true);
      let state = simulation.snapshot();
      let reboundSpeed = 0;
      let horizontalImpulseAfterBounce = 0;
      for (let i = 0; i < 100; i += 1) {
        state = simulation.step({ moveX: 0, springHeld: false, springReleased: false }, FIXED_DT);
        reboundSpeed = Math.max(reboundSpeed, state.vy);
        if (state.vy > 0 && horizontalImpulseAfterBounce === 0) horizontalImpulseAfterBounce = state.vx;
      }
      expect(reboundSpeed).toBeGreaterThan(5);
      expect(horizontalImpulseAfterBounce).toBeGreaterThan(1.1);
    } finally {
      simulation.dispose();
    }
  });

  it.each(WORLD_08_LEVELS)('$id: guided route uses its forms and reaches the goal', async (level) => {
    const result = await runGuidedRoute(level);
    for (const form of level.allowedForms.filter((form) => form !== 'normal')) expect(result.requiredFormsUsed, JSON.stringify(result)).toContain(form);
    expect(result.phase, JSON.stringify(result)).toBe('won');
    expect(result.elapsedMs).toBeLessThanOrEqual(level.timeLimitMs);
    expect(result.rank, JSON.stringify(result)).toBe('S+');
    if (level.id === 'w08-l03') expect(result.gatesOpened).toContain('clock-gate');
  });
});
