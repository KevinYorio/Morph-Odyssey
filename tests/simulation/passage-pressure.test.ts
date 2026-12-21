import { describe, expect, it } from 'vitest';
import { WORLD_03_LEVELS } from '../../src/levels/world03';
import { createSession, FALL_PENALTY_MS } from '../../src/simulation/session';
import type { FormId, LevelDefinition } from '../../src/levels/types';

const neutral = { moveX: 0, springHeld: false, springReleased: false };
const source = WORLD_03_LEVELS[1]!;

function isolate(changes: Partial<LevelDefinition>): LevelDefinition {
  return { ...source, platforms: [], gaps: [], timedGates: [], ...changes };
}

async function cross(form: FormId, platform: LevelDefinition['platforms'][number]): Promise<number> {
  const x = 4;
  const session = await createSession(isolate({ platforms: [{ ...platform, x }] }), 'training', 0);
  try {
    session.simulation.applyForm(form);
    for (let i = 0; i < 195; i++) session.step({ ...neutral, moveX: 1 });
    return session.snapshot().simulation.x;
  } finally {
    session.simulation.dispose();
  }
}

describe('lectura de espacios y consecuencias', () => {
  it('Natural acelera a más de 7.5 unidades/s y frena al soltar', async () => {
    const session = await createSession(isolate({}), 'training', 0);
    try {
      for (let i = 0; i < 58; i++) session.step({ ...neutral, moveX: 1 });
      expect(session.snapshot().simulation.vx).toBeGreaterThan(7.5);
      for (let i = 0; i < 23; i++) session.step(neutral);
      expect(session.snapshot().simulation.vx).toBeLessThan(.25);
    } finally {
      session.simulation.dispose();
    }
  });

  it('reserva la fisura baja para Lámina y el bolsillo profundo para Miniatura', async () => {
    const flat = source.platforms.find((platform) => platform.passage === 'flat-slot')!;
    const compact = source.platforms.find((platform) => platform.passage === 'mini-slot')!;
    expect(await cross('sheet', flat)).toBeGreaterThan(6);
    expect(await cross('mini', flat)).toBeLessThan(3);
    expect(await cross('mini', compact)).toBeGreaterThan(6);
    expect(await cross('sheet', compact)).toBeLessThan(4);
  });

  it('no abre una puerta cerrada aunque el jugador empuje y cruza al empezar la ventana', async () => {
    const gate = { id: 'iris', x: 3.5, y: 1.8, width: .5, height: 3.6, periodSeconds: 3, openSeconds: .75, phase: 1.8 };
    const session = await createSession(isolate({ timedGates: [gate] }), 'training', 0);
    try {
      for (let i = 0; i < 105; i++) session.step({ ...neutral, moveX: 1 });
      expect(session.snapshot().simulation.gateOpen.iris).toBe(false);
      expect(session.snapshot().simulation.x).toBeLessThan(gate.x - gate.width / 2);
      for (let i = 0; i < 110; i++) session.step({ ...neutral, moveX: 1 });
      expect(session.snapshot().simulation.x).toBeGreaterThan(gate.x + 1);
    } finally {
      session.simulation.dispose();
    }
  });

  it('una caída consume tiempo competitivo y conserva el reloj de práctica', async () => {
    for (const mode of ['campaign', 'timeTrial', 'training'] as const) {
      const session = await createSession(isolate({}), mode, 0);
      try {
        session.simulation.playerBody.setTranslation({ x: 4, y: -6 }, true);
        const result = session.step(neutral, undefined, 8);
        expect(result.simulation.safeReturn).toBe(true);
        expect(result.elapsedMs).toBe(mode === 'training' ? 8 : 8 + FALL_PENALTY_MS);
      } finally {
        session.simulation.dispose();
      }
    }
  });
});
