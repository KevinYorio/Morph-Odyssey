import { describe, expect, it } from 'vitest';
import { validateLevels } from '../../src/levels';
import { WORLD_01_LEVELS } from '../../src/levels/world01';
import { createSession } from '../../src/simulation/session';
import { FIXED_DT } from '../../src/simulation/levelSimulation';
import { runGuidedRoute } from '../helpers/routeFixture';

describe('contenido del mundo 1', () => {
  it('uses clock delta independently and freezes it during pause', async () => {
    const session = await createSession(WORLD_01_LEVELS[0]!);
    const input = { moveX: 0, springHeld: false, springReleased: false };
    try {
      session.step(input, FIXED_DT, 1_500);
      expect(session.countdownRemainingMs).toBe(1_500);
      session.step(input, FIXED_DT, 1_500);
      expect(session.phase).toBe('running');
      session.step(input, FIXED_DT, 250);
      expect(session.elapsedMs).toBe(250);
      session.togglePause();
      session.step(input, FIXED_DT, 10_000);
      expect(session.elapsedMs).toBe(250);
      session.togglePause();
      session.step(input, FIXED_DT, 750);
      expect(session.elapsedMs).toBe(1_000);
    } finally {
      session.simulation.dispose();
    }
  });

  it('declara tres niveles diferentes, con el desbloqueo y la ruta semántica esperados', () => {
    expect(WORLD_01_LEVELS.map((level) => level.id)).toEqual(['w01-l01', 'w01-l02', 'w01-l03']);
    expect(new Set(WORLD_01_LEVELS.map((level) => JSON.stringify(level.platforms))).size).toBe(3);
    expect(WORLD_01_LEVELS.every((level) => level.allowedForms.includes('spring') && level.unlocksForm === 'spring')).toBe(true);
    expect(WORLD_01_LEVELS.every((level) => !level.damageEnabled)).toBe(true);
    expect(WORLD_01_LEVELS[1]!.movingPlatforms).toHaveLength(1);
    expect(WORLD_01_LEVELS[2]!.timedGates).toHaveLength(1);
    expect(validateLevels(WORLD_01_LEVELS)).toEqual([]);
  });

  it('empieza el reloj después de 3 segundos exactos', async () => {
    const session = await createSession(WORLD_01_LEVELS[0]!);
    try {
      for (let i = 0; i < 359; i += 1) session.step({ moveX: 0, springHeld: false, springReleased: false });
      expect(session.phase).toBe('countdown');
      expect(session.elapsedMs).toBe(0);
      session.step({ moveX: 0, springHeld: false, springReleased: false });
      expect(session.phase).toBe('running');
      expect(session.elapsedMs).toBe(0);
    } finally {
      session.simulation.dispose();
    }
  });

  it('Natural se desliza con entrada horizontal y Resorte genera el impulso alto', async () => {
    const session = await createSession(WORLD_01_LEVELS[0]!);
    try {
      for (let i = 0; i < 360; i += 1) session.step({ moveX: 0, springHeld: false, springReleased: false });
      for (let i = 0; i < 90; i += 1) session.step({ moveX: 1, springHeld: false, springReleased: false });
      const before = session.simulation.playerBody.translation();
      expect(before.y).toBeLessThan(0.7);
      expect(before.x).toBeGreaterThan(1.2);

      session.step({ moveX: 0, springHeld: false, springReleased: false, transform: 'next' });
      for (let i = 0; i < 22; i += 1) session.step({ moveX: 0, springHeld: false, springReleased: false });
      for (let i = 0; i < 100; i += 1) session.step({ moveX: 0, springHeld: true, springReleased: false });
      session.step({ moveX: 0, springHeld: false, springReleased: true });
      session.step({ moveX: 0, springHeld: false, springReleased: false });
      expect(session.simulation.playerBody.linvel().y).toBeGreaterThan(5);
    } finally {
      session.simulation.dispose();
    }
  });

  it('integra la física con timestep fijo sin depender de un renderer', async () => {
    const session = await createSession(WORLD_01_LEVELS[0]!);
    try {
      for (let i = 0; i < 120; i += 1) session.simulation.step({ moveX: 1, springHeld: false, springReleased: false }, FIXED_DT);
      const state = session.simulation.snapshot();
      expect(Number.isFinite(state.x) && Number.isFinite(state.y)).toBe(true);
      expect(state.x).toBeGreaterThan(1);
    } finally {
      session.simulation.dispose();
    }
  });

  it.each(WORLD_01_LEVELS)('$id: el fixture humanoide completa obstáculos, usa Resorte y llega a tiempo', async (level) => {
    const result = await runGuidedRoute(level);
    expect(result.requiredFormsUsed).toContain('spring');
    expect(result.phase, JSON.stringify(result)).toBe('won');
    expect(result.elapsedMs).toBeLessThanOrEqual(level.timeLimitMs);
    expect(result.rank).toBe('S+');
    expect(result.obstaclesPassed).toHaveLength(level.platforms.length + level.timedGates.length);
    if (level.timedGates.length > 0) expect(result.gatesOpened).toContain(level.timedGates[0]!.id);
    if (level.gaps.length > 0) {
      expect(result.movingPlatformLanded).toBe(true);
      expect(result.gapCrossed).toBe(true);
      expect(result.movingPlatformTravel[0]).toBeGreaterThan(1);
    }
  });
});
