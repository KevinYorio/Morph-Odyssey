import { describe, expect, it } from 'vitest';
import { generateEndlessSegment } from '../../src/modes/endless';
import { createSession } from '../../src/simulation/session';
import { FIXED_DT } from '../../src/simulation/levelSimulation';

describe('reglas de los modos', () => {
  it('entrenamiento permite superar el límite, pausar y terminar sin rango', async () => {
    const generated = generateEndlessSegment(3, 0, ['normal']);
    const { environmentalFront: _front, ...practiceLevel } = generated.level;
    practiceLevel.timeLimitMs = 1_000;
    const session = await createSession(practiceLevel, 'training', 0);
    try {
      session.togglePause();
      expect(session.phase).toBe('paused');
      const pausedElapsed = session.elapsedMs;
      session.step({ moveX: 1, springHeld: false, springReleased: false }, FIXED_DT);
      expect(session.elapsedMs).toBe(pausedElapsed);
      session.togglePause();
      for (let index = 0; index < 2_000 && session.phase === 'running'; index += 1) {
        session.step({ moveX: 1, springHeld: false, springReleased: false }, FIXED_DT);
      }
      expect(session.phase).toBe('won');
      expect(session.elapsedMs).toBeGreaterThan(practiceLevel.timeLimitMs);
      expect(session.rank()).toBeNull();
    } finally {
      session.simulation.dispose();
    }
  });

  it('contrarreloj ignora pausa y convierte la pérdida de foco en intento inválido', async () => {
    const level = generateEndlessSegment(5, 0, ['normal']).level;
    const session = await createSession(level, 'timeTrial', 0);
    try {
      session.togglePause();
      expect(session.phase).toBe('running');
      session.invalidate('pérdida de foco');
      expect(session.phase).toBe('invalid');
      expect(session.invalidReason).toBe('pérdida de foco');
      expect(session.rank()).toBeNull();
    } finally {
      session.simulation.dispose();
    }
  });
});
