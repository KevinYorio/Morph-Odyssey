import type { SessionInput } from '../simulation/session';
import type { GamepadAction } from '../persistence/save';

export type UiAction = 'confirm' | 'cancel' | 'up' | 'down' | 'left' | 'right';

export interface InputFrame extends SessionInput {
  restartPressed: boolean;
  pausePressed: boolean;
  uiActions: UiAction[];
  source: 'keyboard' | 'gamepad';
}

const DEFAULT_KEYS = {
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  action: ['Space'],
  previous: ['KeyQ', 'KeyZ'],
  next: ['KeyE', 'KeyX'],
  restart: ['KeyR'],
  pause: ['Escape'],
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  confirm: ['Enter', 'Space'],
  cancel: ['Escape'],
} as const;

const DEFAULT_GAMEPAD: Record<GamepadAction, number> = {
  left: 14, right: 15, up: 12, down: 13, action: 0, previous: 4, next: 5, restart: 3, pause: 9, confirm: 0, cancel: 1,
};
const MORPH_CHORD_MS = 34;

export type KeyboardAction = 'left' | 'right' | 'up' | 'down' | 'action' | 'previous' | 'next' | 'restart' | 'pause' | 'confirm' | 'cancel';

export class InputManager {
  readonly keys = new Set<string>();
  private readonly actionDown = new Map<number, boolean>();
  private readonly uiQueue: UiAction[] = [];
  private pendingMorph: { direction: 'previous' | 'next'; timestamp: number } | null = null;
  private queuedTransform: 'previous' | 'next' | 'normal' | undefined;
  private springReleaseQueued = false;
  private actionPressQueued = false;
  private restartQueued = false;
  private pauseQueued = false;
  private readonly previousButtons = new Map<number, boolean>();
  private readonly captureBlockedButtons = new Set<number>();
  private source: 'keyboard' | 'gamepad' = 'keyboard';
  private captureHandler: ((code: string) => void) | null = null;
  private bindings: Partial<Record<KeyboardAction, string>> = {};
  private gamepadBindings: Partial<Record<GamepadAction, number>> = {};
  private captureGamepadHandler: ((index: number) => void) | null = null;
  deadzone = 0.18;
  sensitivity = 1;
  vibrationEnabled = false;
  enabled = true;

  setBindings(bindings: Partial<Record<KeyboardAction, string>>): void { this.bindings = { ...bindings }; }
  setGamepadBindings(bindings: Partial<Record<GamepadAction, number>>): void {
    const changed = (Object.keys(DEFAULT_GAMEPAD) as GamepadAction[]).some((action) => this.gamepadBindings[action] !== bindings[action]);
    if (!changed) return;
    this.gamepadBindings = { ...bindings };
    this.actionDown.clear();
  }

  captureNextKey(handler: (code: string) => void): void { this.captureHandler = handler; }
  captureNextGamepad(handler: (index: number) => void): void { this.captureGamepadHandler = handler; }

  vibrate(duration = 55, magnitude = 0.35): void {
    if (!this.vibrationEnabled) return;
    const pad = Array.from(navigator.getGamepads?.() ?? []).find((candidate) => candidate?.connected) as (Gamepad & {
      vibrationActuator?: { playEffect(type: 'dual-rumble', params: { duration: number; strongMagnitude: number; weakMagnitude: number }): Promise<string> };
    }) | undefined;
    void pad?.vibrationActuator?.playEffect('dual-rumble', {
      duration,
      strongMagnitude: Math.min(1, Math.max(0, magnitude)),
      weakMagnitude: Math.min(1, Math.max(0, magnitude * 0.55)),
    }).catch(() => undefined);
  }

  constructor() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);
    window.addEventListener('gamepadconnected', this.onGamepadConnected);
    window.addEventListener('gamepaddisconnected', this.onGamepadDisconnected);
  }

  consume(): InputFrame {
    const now = performance.now();
    if (this.pendingMorph && now - this.pendingMorph.timestamp >= MORPH_CHORD_MS) {
      this.queuedTransform = this.pendingMorph.direction;
      this.pendingMorph = null;
    }
    const gamepadAxis = this.readGamepadAxis();
    const keyboardAxis = Number(this.keyDown('right')) - Number(this.keyDown('left'));
    const axis = Math.abs(gamepadAxis) > 0 ? gamepadAxis : keyboardAxis;
    const gamepadAxisY = this.readGamepadVerticalAxis();
    const keyboardAxisY = Number(this.keyDown('up')) - Number(this.keyDown('down'));
    const axisY = Math.abs(gamepadAxisY) > 0 ? gamepadAxisY : keyboardAxisY;
    const pad = Array.from(navigator.getGamepads?.() ?? []).find((candidate) => candidate?.connected) ?? null;
    let capturedPad = false;
    if (pad && this.captureGamepadHandler) {
      for (let index = 0; index < pad.buttons.length; index += 1) {
        const down = pad.buttons[index]?.pressed ?? false;
        const wasDown = this.previousButtons.get(index) ?? false;
        if (down && !wasDown) {
          const handler = this.captureGamepadHandler;
          this.captureGamepadHandler = null;
          handler(index);
          this.captureBlockedButtons.add(index);
          capturedPad = true;
          break;
        }
      }
    }
    if (pad) for (let index = 0; index < pad.buttons.length; index += 1) this.previousButtons.set(index, pad.buttons[index]?.pressed ?? false);
    const buttonCache = new Map<number, { down: boolean; pressed: boolean; released: boolean }>();
    const button = (action: GamepadAction): { down: boolean; pressed: boolean; released: boolean } => {
      const index = this.gamepadBindings[action] ?? DEFAULT_GAMEPAD[action];
      const cached = buttonCache.get(index);
      if (cached) return cached;
      const down = this.buttonDown(index);
      if (this.captureBlockedButtons.has(index)) {
        this.actionDown.set(index, down);
        if (!down) this.captureBlockedButtons.delete(index);
        const neutral = { down: false, pressed: false, released: false };
        buttonCache.set(index, neutral);
        return neutral;
      }
      const previous = this.actionDown.get(index) ?? false;
      this.actionDown.set(index, down);
      if (down) this.source = 'gamepad';
      const result = { down: !capturedPad && down, pressed: !capturedPad && down && !previous, released: !capturedPad && !down && previous };
      buttonCache.set(index, result);
      return result;
    };
    const padAction = button('action');
    const padConfirm = button('confirm');
    const padCancel = button('cancel');
    const padRestart = button('restart');
    const padPrevious = button('previous');
    const padNext = button('next');
    const padPause = button('pause');
    const padUp = button('up');
    const padDown = button('down');
    const padLeft = button('left');
    const padRight = button('right');
    if (padPrevious.pressed) this.morphKey('previous');
    if (padNext.pressed) this.morphKey('next');
    if (padConfirm.pressed) this.uiQueue.push('confirm');
    if (padCancel.pressed) this.uiQueue.push('cancel');
    const result: InputFrame = {
      moveX: axis,
      moveY: axisY,
      springHeld: this.keyDown('action') || padAction.down,
      springReleased: this.springReleaseQueued || padAction.released,
      actionPressed: this.actionPressQueued || padAction.pressed,
      ...(this.queuedTransform ? { transform: this.queuedTransform } : {}),
      restartPressed: this.restartQueued || padRestart.pressed,
      pausePressed: this.pauseQueued || padPause.pressed,
      uiActions: [...this.uiQueue.splice(0), ...(padUp.pressed ? ['up' as const] : []), ...(padDown.pressed ? ['down' as const] : []), ...(padLeft.pressed ? ['left' as const] : []), ...(padRight.pressed ? ['right' as const] : [])],
      source: this.source,
    };
    this.queuedTransform = undefined;
    this.springReleaseQueued = false;
    this.actionPressQueued = false;
    this.restartQueued = false;
    this.pauseQueued = false;
    return result;
  }

  heldOnly(): InputFrame {
    const gamepadAxis = this.readGamepadAxis();
    const gamepadAxisY = this.readGamepadVerticalAxis();
    const keyboardAxis = Number(this.keyDown('right')) - Number(this.keyDown('left'));
    const keyboardAxisY = Number(this.keyDown('up')) - Number(this.keyDown('down'));
    return {
      moveX: Math.abs(gamepadAxis) > 0 ? gamepadAxis : keyboardAxis,
      moveY: Math.abs(gamepadAxisY) > 0 ? gamepadAxisY : keyboardAxisY,
      springHeld: this.keyDown('action') || this.buttonDown(this.gamepadBindings.action ?? DEFAULT_GAMEPAD.action),
      springReleased: false,
      restartPressed: false,
      pausePressed: false,
      uiActions: [],
      source: this.source,
    };
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.removeEventListener('gamepadconnected', this.onGamepadConnected);
    window.removeEventListener('gamepaddisconnected', this.onGamepadDisconnected);
  }

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (!this.enabled || event.repeat) return;
    if (this.captureHandler) {
      event.preventDefault();
      const handler = this.captureHandler;
      this.captureHandler = null;
      handler(event.code);
      return;
    }
    const isGameKey = Object.values(DEFAULT_KEYS).some((codes) => codes.includes(event.code as never));
    const isBoundKey = (Object.keys(DEFAULT_KEYS) as KeyboardAction[]).some((action) => this.matches(action, event.code));
    if (isGameKey || isBoundKey) event.preventDefault();
    this.keys.add(event.code);
    this.source = 'keyboard';

    if (this.matches('action', event.code)) {
      this.actionPressQueued = true;
      if (this.matches('confirm', event.code)) this.uiQueue.push('confirm');
      return;
    }
    if (this.matches('previous', event.code)) this.morphKey('previous');
    if (this.matches('next', event.code)) this.morphKey('next');
    if (this.matches('restart', event.code)) this.restartQueued = true;
    if (this.matches('pause', event.code)) this.pauseQueued = true;
    if (this.matches('up', event.code)) this.uiQueue.push('up');
    if (this.matches('down', event.code)) this.uiQueue.push('down');
    if (this.matches('left', event.code)) this.uiQueue.push('left');
    if (this.matches('right', event.code)) this.uiQueue.push('right');
    if (this.matches('confirm', event.code)) this.uiQueue.push('confirm');
    if (this.matches('cancel', event.code)) this.uiQueue.push('cancel');
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    if (this.matches('action', event.code) && this.keys.has(event.code)) this.springReleaseQueued = true;
    this.keys.delete(event.code);
  };

  private readonly onBlur = (): void => {
    if (this.keyDown('action')) this.springReleaseQueued = true;
    this.keys.clear();
    this.pendingMorph = null;
    this.captureHandler = null;
    this.captureGamepadHandler = null;
  };

  private readonly onGamepadConnected = (): void => { this.source = 'gamepad'; };
  private readonly onGamepadDisconnected = (): void => { this.source = 'keyboard'; this.previousButtons.clear(); this.actionDown.clear(); this.captureGamepadHandler = null; };

  private morphKey(direction: 'previous' | 'next'): void {
    const now = performance.now();
    if (this.pendingMorph && this.pendingMorph.direction !== direction && now - this.pendingMorph.timestamp <= MORPH_CHORD_MS) {
      this.queuedTransform = 'normal';
      this.pendingMorph = null;
      return;
    }
    if (this.pendingMorph && now - this.pendingMorph.timestamp > MORPH_CHORD_MS) this.queuedTransform = this.pendingMorph.direction;
    this.pendingMorph = { direction, timestamp: now };
  }

  private matches(action: KeyboardAction, code: string): boolean {
    const binding = this.bindings[action];
    return binding ? binding === code : DEFAULT_KEYS[action].includes(code as never);
  }

  private keyDown(action: KeyboardAction): boolean {
    const binding = this.bindings[action];
    return binding ? this.keys.has(binding) : DEFAULT_KEYS[action].some((code) => this.keys.has(code));
  }

  private readGamepadAxis(): number {
    const pad = Array.from(navigator.getGamepads?.() ?? []).find((candidate) => candidate?.connected) ?? null;
    if (!pad) return 0;
    let axis = pad.axes[0] ?? 0;
    if (pad.buttons[this.gamepadBindings.left ?? DEFAULT_GAMEPAD.left]?.pressed) axis = -1;
    if (pad.buttons[this.gamepadBindings.right ?? DEFAULT_GAMEPAD.right]?.pressed) axis = 1;
    const magnitude = Math.abs(axis);
    if (magnitude <= this.deadzone) return 0;
    const normalized = Math.sign(axis) * Math.min(1, (magnitude - this.deadzone) / (1 - this.deadzone));
    this.source = 'gamepad';
    return Math.sign(normalized) * Math.pow(Math.abs(normalized), 1 / Math.max(0.25, this.sensitivity));
  }

  private readGamepadVerticalAxis(): number {
    const pad = Array.from(navigator.getGamepads?.() ?? []).find((candidate) => candidate?.connected) ?? null;
    if (!pad) return 0;
    let axis = pad.axes[1] ?? 0;
    if (pad.buttons[this.gamepadBindings.up ?? DEFAULT_GAMEPAD.up]?.pressed) axis = -1;
    if (pad.buttons[this.gamepadBindings.down ?? DEFAULT_GAMEPAD.down]?.pressed) axis = 1;
    const magnitude = Math.abs(axis);
    if (magnitude <= this.deadzone) return 0;
    const normalized = Math.sign(axis) * Math.min(1, (magnitude - this.deadzone) / (1 - this.deadzone));
    this.source = 'gamepad';
    return -Math.sign(normalized) * Math.pow(Math.abs(normalized), 1 / Math.max(0.25, this.sensitivity));
  }

  private buttonDown(index: number): boolean {
    const pad = Array.from(navigator.getGamepads?.() ?? []).find((candidate) => candidate?.connected) ?? null;
    return pad?.buttons[index]?.pressed ?? false;
  }

}
