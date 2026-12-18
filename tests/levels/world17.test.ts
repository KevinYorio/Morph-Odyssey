import { describe, expect, it } from 'vitest';
import { validateLevels } from '../../src/levels';
import { WORLD_17_LEVELS } from '../../src/levels/world17';
import type { LevelDefinition } from '../../src/levels/types';
import { FIXED_DT, LevelSimulation } from '../../src/simulation/levelSimulation';
import { runGuidedRoute } from '../helpers/routeFixture';

describe('contenido del mundo 17', () => {
  it('declares anchors, flooded routes, and the rising-shaft finale', () => {
    expect(WORLD_17_LEVELS.map((level) => level.id)).toEqual(['w17-l01', 'w17-l02', 'w17-l03']);
    expect(WORLD_17_LEVELS[0]!.unlocksForm).toBe('rope');
    expect(WORLD_17_LEVELS.every((level) => level.biome === 'abyssal-cavern' && level.damageEnabled)).toBe(true);
    expect(validateLevels(WORLD_17_LEVELS)).toEqual([]);
    const invalid: LevelDefinition = { ...WORLD_17_LEVELS[0]!, allowedForms: ['normal'] };
    expect(validateLevels([invalid])).toContain('w17-l01: rope anchors require Rope in allowedForms');
  });

  it('attaches within reach, limits extension, and releases on action-up', async () => {
    const simulation = await LevelSimulation.create(WORLD_17_LEVELS[0]!);
    try {
      simulation.applyForm('rope');
      let state = simulation.step({ moveX: 1, springHeld: false, springReleased: false, ropeActionHeld: true, ropeActionPressed: true }, FIXED_DT);
      expect(state.ropeAnchorId).toBe('stalactite-hook');
      expect(state.ropeLength).not.toBeNull();
      expect(state.ropeAnchorsUsed).toContain('stalactite-hook');
      for (let i = 0; i < 240; i += 1) {
        state = simulation.step({ moveX: 1, springHeld: false, springReleased: false, ropeActionHeld: true }, FIXED_DT);
      }
      const anchor = WORLD_17_LEVELS[0]!.ropeAnchors![0]!;
      expect(Math.hypot(state.x - anchor.x, state.y - anchor.y)).toBeLessThanOrEqual((state.ropeLength ?? 0) + 0.2);
      state = simulation.step({ moveX: 0, springHeld: false, springReleased: false, ropeActionHeld: true, ropeActionPressed: true }, FIXED_DT);
      expect(state.ropeAnchorId).toBeNull();
      expect(state.ropeLength).toBeNull();
      state = simulation.step({ moveX: 0, springHeld: false, springReleased: false, ropeActionHeld: true }, FIXED_DT);
      expect(state.ropeAnchorId).toBeNull();
      state = simulation.step({ moveX: 0, springHeld: false, springReleased: false, ropeActionHeld: false }, FIXED_DT);
      expect(state.ropeAnchorId).toBeNull();
      state = simulation.step({ moveX: 0, springHeld: false, springReleased: false, ropeActionHeld: true, ropeActionPressed: true }, FIXED_DT);
      expect(state.ropeAnchorId).toBe('stalactite-hook');
    } finally {
      simulation.dispose();
    }
  });

  it('Hielo congela el tramo inundado y evita el daño del agua', async () => {
    const simulation = await LevelSimulation.create(WORLD_17_LEVELS[1]!);
    try {
      simulation.applyForm('liquid');
      for (let i = 0; i < 900 && simulation.snapshot().x < 22.1; i += 1) simulation.step({ moveX: 1, springHeld: false, springReleased: false }, FIXED_DT);
      expect(simulation.snapshot().x).toBeGreaterThanOrEqual(22.1);
      simulation.applyForm('ice');
      for (let i = 0; i < 600 && simulation.snapshot().x < 25; i += 1) simulation.step({ moveX: 1, springHeld: false, springReleased: false }, FIXED_DT);
      expect(simulation.snapshot().x).toBeGreaterThan(25);
      expect(simulation.snapshot().health).toBe(100);
      expect(simulation.snapshot().frozenSurfaces['flooded-shelf']).toBe(true);
    } finally {
      simulation.dispose();
    }
  });

  it.each(WORLD_17_LEVELS)('$id: guided route uses every form and reaches S+', async (level) => {
    const result = await runGuidedRoute(level);
    for (const form of level.allowedForms.filter((form) => form !== 'normal')) expect(result.requiredFormsUsed, JSON.stringify(result)).toContain(form);
    expect(result.phase, JSON.stringify(result)).toBe('won');
    expect(result.elapsedMs).toBeLessThanOrEqual(level.timeLimitMs);
    expect(result.rank, JSON.stringify(result)).toBe('S+');
    for (const anchor of level.ropeAnchors ?? []) expect(result.ropeAnchorsUsed, JSON.stringify(result)).toContain(anchor.id);
  });
});
