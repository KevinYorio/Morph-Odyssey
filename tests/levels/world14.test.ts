import { describe, expect, it } from 'vitest';
import { validateLevels } from '../../src/levels';
import { WORLD_14_LEVELS } from '../../src/levels/world14';
import type { LevelDefinition } from '../../src/levels/types';
import { FIXED_DT, LevelSimulation } from '../../src/simulation/levelSimulation';
import { runGuidedRoute } from '../helpers/routeFixture';

describe('contenido del mundo 14', () => {
  it('declares connected, reachable circuits and unlocks Electricity', () => {
    expect(WORLD_14_LEVELS.map((level) => level.id)).toEqual(['w14-l01', 'w14-l02', 'w14-l03']);
    expect(WORLD_14_LEVELS[0]!.unlocksForm).toBe('spark');
    expect(WORLD_14_LEVELS.every((level) => level.biome === 'neon-lab' && level.damageEnabled)).toBe(true);
    expect(validateLevels(WORLD_14_LEVELS)).toEqual([]);
    const invalid: LevelDefinition = {
      ...WORLD_14_LEVELS[0]!,
      circuitNodes: WORLD_14_LEVELS[0]!.circuitNodes!.map((node) => node.id === 'first-relay' ? { ...node, links: ['missing-node'] } : node),
    };
    expect(validateLevels([invalid])).toContain('w14-l01/first-relay: circuit link references missing node missing-node');
  });

  it('enters the terminal, traverses its circuit, and opens the connected gate', async () => {
    const simulation = await LevelSimulation.create(WORLD_14_LEVELS[0]!);
    try {
      simulation.applyForm('spark');
      simulation.playerBody.setTranslation({ x: 2.8, y: 0.7 }, true);
      simulation.playerBody.setLinvel({ x: 0, y: 0 }, true);
      let state = simulation.step({ moveX: 0, moveY: 0, springHeld: false, springReleased: false }, FIXED_DT);
      expect(state.circuitActive).toBe(true);
      expect(simulation.canApplyForm('normal')).toBe(false);
      for (let i = 0; i < 240; i += 1) state = simulation.step({ moveX: 1, moveY: 0, springHeld: false, springReleased: false }, FIXED_DT);
      expect(state.circuitNodesReached).toContain('exit-terminal');
      expect(state.circuitGatesOpen['first-gate']).toBe(true);
      expect(state.circuitActive).toBe(false);
    } finally {
      simulation.dispose();
    }
  });

  it('uses vertical input to choose the upper circuit branch', async () => {
    const simulation = await LevelSimulation.create(WORLD_14_LEVELS[0]!);
    try {
      simulation.applyForm('spark');
      simulation.playerBody.setTranslation({ x: 2.8, y: 0.7 }, true);
      let state = simulation.step({ moveX: 0, moveY: 0, springHeld: false, springReleased: false }, FIXED_DT);
      for (let i = 0; i < 120 && !state.circuitNodesReached.includes('junction'); i += 1) {
        state = simulation.step({ moveX: 1, moveY: 0, springHeld: false, springReleased: false }, FIXED_DT);
      }
      for (let i = 0; i < 80 && !state.circuitNodesReached.includes('upper-rail'); i += 1) {
        state = simulation.step({ moveX: 1, moveY: 1, springHeld: false, springReleased: false }, FIXED_DT);
      }
      expect(state.circuitNodesReached).toContain('upper-rail');
      expect(state.circuitNodesReached).not.toContain('lower-rail');
    } finally {
      simulation.dispose();
    }
  });

  it.each(WORLD_14_LEVELS)('$id: guided route uses every form and reaches S+', async (level) => {
    const result = await runGuidedRoute(level);
    for (const form of level.allowedForms.filter((form) => form !== 'normal')) expect(result.requiredFormsUsed, JSON.stringify(result)).toContain(form);
    expect(result.phase, JSON.stringify(result)).toBe('won');
    expect(result.elapsedMs).toBeLessThanOrEqual(level.timeLimitMs);
    expect(result.rank, JSON.stringify(result)).toBe('S+');
    for (const gate of level.circuitGates ?? []) expect(result.circuitNodesReached, JSON.stringify(result)).toContain(gate.nodeId);
  });
});
