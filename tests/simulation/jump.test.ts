import { describe, expect, it } from 'vitest';
import { WORLD_01_LEVELS } from '../../src/levels/world01';
import { createSession } from '../../src/simulation/session';

const idle = { moveX: 0, springHeld: false, springReleased: false };

describe('the action button in the first level', () => {
  it('gives Natural a short grounded hop without an aerial double jump', async () => {
    const session = await createSession(WORLD_01_LEVELS[0]!, 'training', 0);
    try {
      for (let tick = 0; tick < 30; tick++) session.step(idle);
      const ground = session.snapshot().simulation;
      expect(ground.grounded).toBe(true);
      const lift = session.step({ ...idle, actionPressed: true }).simulation;
      expect(lift.vy).toBeGreaterThan(3);
      expect(lift.grounded).toBe(false);
      const secondTap = session.step({ ...idle, actionPressed: true }).simulation;
      expect(secondTap.vy).toBeLessThan(lift.vy);
      let peak = lift.y;
      for (let tick = 0; tick < 55; tick++) peak = Math.max(peak, session.step(idle).simulation.y);
      expect(peak - ground.y).toBeGreaterThan(.28);
      expect(peak - ground.y).toBeLessThan(.52);
      expect(session.snapshot().simulation.grounded).toBe(true);
    } finally {
      session.simulation.dispose();
    }
  });

  it('launches Spring on a quick tap and scales the impulse with charge', async () => {
    const session = await createSession(WORLD_01_LEVELS[0]!, 'training', 0);
    try {
      session.step({ ...idle, transform: 'next' });
      for (let tick = 0; tick < 45; tick++) session.step(idle);
      expect(session.snapshot().form).toBe('spring');
      const quick = session.step({ ...idle, actionPressed: true, springReleased: true }).simulation;
      expect(quick.vy).toBeGreaterThan(5);
      for (let tick = 0; tick < 95; tick++) session.step(idle);
      for (let tick = 0; tick < 105; tick++) session.step({ ...idle, springHeld: true });
      const charged = session.step({ ...idle, springReleased: true }).simulation;
      expect(charged.vy).toBeGreaterThan(quick.vy + 6);
    } finally {
      session.simulation.dispose();
    }
  });
});
