import { afterEach, describe, expect, it, vi } from 'vitest';
import { InputManager } from '../../src/input/input';

function keyEvent(type: string, code: string): Event {
  const event = new Event(type, { cancelable: true });
  Object.defineProperties(event, { code: { value: code }, repeat: { value: false } });
  return event;
}

describe('reasignación y detección de entrada', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('aplica las teclas reasignadas a movimiento, acción y navegación', () => {
    const windowTarget = new EventTarget();
    vi.stubGlobal('window', windowTarget);
    vi.stubGlobal('navigator', { getGamepads: () => [] });
    const input = new InputManager();
    input.setBindings({ left: 'KeyJ', up: 'KeyI', action: 'KeyK', confirm: 'KeyK' });
    try {
      windowTarget.dispatchEvent(keyEvent('keydown', 'KeyJ'));
      windowTarget.dispatchEvent(keyEvent('keydown', 'KeyI'));
      windowTarget.dispatchEvent(keyEvent('keydown', 'KeyK'));
      const frame = input.consume();
      expect(frame.moveX).toBe(-1);
      expect(frame.moveY).toBe(1);
      expect(frame.springHeld).toBe(true);
      expect(frame.magnetActionPressed).toBe(true);
      expect(frame.uiActions).toContain('confirm');
    } finally {
      input.dispose();
    }
  });

  it('detecta conexión y reasigna botones del mando sin entradas fantasma', () => {
    const windowTarget = new EventTarget();
    const buttons = Array.from({ length: 16 }, () => ({ pressed: false, touched: false, value: 0 }));
    const pad = { connected: true, axes: [0, 0], buttons };
    vi.stubGlobal('window', windowTarget);
    vi.stubGlobal('navigator', { getGamepads: () => [pad] });
    const input = new InputManager();
    input.setGamepadBindings({ action: 2, previous: 6 });
    const captured: number[] = [];
    try {
      input.captureNextGamepad((index) => captured.push(index));
      buttons[7]!.pressed = true;
      expect(input.consume().springHeld).toBe(false);
      expect(captured).toEqual([7]);
      buttons[7]!.pressed = false;
      input.consume();
      buttons[2]!.pressed = true;
      expect(input.consume().springHeld).toBe(true);
      expect(input.consume().springHeld).toBe(true);
      buttons[2]!.pressed = false;
      expect(input.consume().springReleased).toBe(true);
    } finally {
      input.dispose();
    }
  });
});
