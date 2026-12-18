import { describe, expect, it } from 'vitest';
import { validateLevels } from '../../src/levels';
import { WORLD_02_LEVELS } from '../../src/levels/world02';
import { runGuidedRoute } from '../helpers/routeFixture';
import { createSession } from '../../src/simulation/session';

describe('contenido del mundo 2', () => {
  it('declares three safe levels and unlocks Miniatura', () => {
    expect(WORLD_02_LEVELS.map((level) => level.id)).toEqual(['w02-l01', 'w02-l02', 'w02-l03']);
    expect(WORLD_02_LEVELS[0]!.unlocksForm).toBe('mini');
    expect(WORLD_02_LEVELS.every((level) => level.biome === 'spore-cavern' && !level.damageEnabled)).toBe(true);
    expect(WORLD_02_LEVELS.flatMap((level) => level.platforms).some((platform) => platform.passage === 'low-ceiling')).toBe(true);
    expect(validateLevels(WORLD_02_LEVELS)).toEqual([]);
  });

  it('rejects growing inside a low ceiling without consuming cooldown', async () => {
    const session = await createSession(WORLD_02_LEVELS[0]!);
    try {
      const idle = { moveX: 0, springHeld: false, springReleased: false };
      for (let i = 0; i < 360; i += 1) session.step(idle);
      session.step({ ...idle, transform: 'next' });
      for (let i = 0; i < 23; i += 1) session.step(idle);
      expect(session.transformations.current).toBe('mini');
      for (let i = 0; i < 240 && session.simulation.snapshot().x < 4.4; i += 1) session.step({ ...idle, moveX: 1 });
      const tunnelState = session.simulation.snapshot();
      expect(tunnelState.x).toBeGreaterThan(4.4);
      expect(tunnelState.x).toBeLessThan(6.5);
      const result = session.step({ ...idle, transform: 'previous' });
      expect(result.transformResult).toBe('rejected-space');
      expect(session.transformations.current).toBe('mini');
      expect(session.transformations.cooldowns.has('mini')).toBe(false);
    } finally {
      session.simulation.dispose();
    }
  });

  it.each(WORLD_02_LEVELS)('$id: the guided route uses its forms and reaches the goal', async (level) => {
    const result = await runGuidedRoute(level);
    for (const form of level.allowedForms.filter((form) => form !== 'normal')) expect(result.requiredFormsUsed).toContain(form);
    expect(result.phase, JSON.stringify(result)).toBe('won');
    expect(result.elapsedMs).toBeLessThanOrEqual(level.timeLimitMs);
    expect(result.rank).toBe('S+');
    expect(result.obstaclesPassed).toHaveLength(level.platforms.length + level.timedGates.length);
    if (level.timedGates.length) expect(result.gatesOpened).toContain(level.timedGates[0]!.id);
  });
});
