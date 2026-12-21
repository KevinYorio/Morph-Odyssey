import { describe, expect, it } from 'vitest';
import { validateLevels } from '../../src/levels';
import { WORLD_01_LEVELS } from '../../src/levels/world01';
import { WORLD_04_LEVELS } from '../../src/levels/world04';
import { createSession } from '../../src/simulation/session';
import { runGuidedRoute } from '../helpers/routeFixture';

describe('contenido del mundo 4', () => {
  it('introduces signaled damage only after the first nine safe levels', () => {
    expect(WORLD_04_LEVELS.map((level) => level.id)).toEqual(['w04-l01', 'w04-l02', 'w04-l03']);
    expect(WORLD_04_LEVELS[0]!.unlocksForm).toBe('stone');
    expect(WORLD_04_LEVELS.every((level) => level.damageEnabled && (level.hazards?.length ?? 0) > 0)).toBe(true);
    expect(validateLevels([...WORLD_01_LEVELS, ...WORLD_04_LEVELS])).toEqual([]);
  });

  it.each(WORLD_04_LEVELS)('$id: Stone resists impact hazards and reaches the goal', async (level) => {
    const result = await runGuidedRoute(level);
    expect(result.requiredFormsUsed).toContain('stone');
    expect(result.phase, JSON.stringify(result)).toBe('won');
    expect(result.rank).toBe('S+');
  });

  it('damages Natural and immediately resets the level when health reaches zero', async () => {
    const source = WORLD_04_LEVELS[0]!;
    const lethalLevel = { ...source, crackedFloors: [], hazards: source.hazards!.map((hazard) => ({ ...hazard, damage: 100 })) };
    const session = await createSession(lethalLevel);
    try {
      const idle = { moveX: 0, springHeld: false, springReleased: false };
      for (let i = 0; i < 360; i += 1) session.step(idle);
      let hit = session.snapshot();
      for (let i = 0; i < 300 && session.phase === 'running'; i += 1) {
        hit = session.step({ ...idle, moveX: 1 });
        if (hit.simulation.health < 100) break;
      }
      expect(hit.simulation.health).toBe(100);
      expect(session.phase).toBe('countdown');
      expect(session.elapsedMs).toBe(0);
      expect(session.transformations.current).toBe('normal');
      expect(session.simulation.snapshot().x).toBeCloseTo(source.spawn.x, 2);
    } finally {
      session.simulation.dispose();
    }
  });
});

