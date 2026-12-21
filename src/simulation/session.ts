import type { Rank } from '../core/ranks';
import { rankForTime } from '../core/ranks';
import { TransformationController, type TransformResult } from '../forms/transformations';
import type { LevelDefinition, FormId } from '../levels/types';
import { FIXED_DT, LevelSimulation, type SimulationInput } from './levelSimulation';

export type GameMode = 'campaign' | 'timeTrial' | 'training' | 'endless';
export type SessionPhase = 'countdown' | 'running' | 'paused' | 'won' | 'timeout' | 'invalid' | 'gameover' | 'segmentComplete';
export const FALL_PENALTY_MS = 2_500;

export interface SessionInput extends SimulationInput {
  transform?: 'previous' | 'next' | 'normal';
  actionPressed?: boolean;
}

export interface SessionSnapshot {
  mode: GameMode;
  phase: SessionPhase;
  countdownMs: number;
  elapsedMs: number;
  remainingMs: number;
  rank: Rank | null;
  form: FormId;
  targetForm: FormId | null;
  morphProgress: number;
  cooldownsMs: Partial<Record<FormId, number>>;
  transformResult: TransformResult | null;
  invalidReason: string | null;
  formsUsed: FormId[];
  simulation: ReturnType<LevelSimulation['snapshot']>;
}

export class GameSession {
  phase: SessionPhase = 'countdown';
  countdownRemainingMs = 3_000;
  elapsedMs = 0;
  transformResult: TransformResult | null = null;
  invalidReason: string | null = null;
  readonly formsUsed = new Set<FormId>(['normal']);
  readonly transformations: TransformationController;

  constructor(readonly level: LevelDefinition, readonly simulation: LevelSimulation, readonly mode: GameMode = 'campaign', countdownMs = 3_000) {
    this.countdownRemainingMs = countdownMs;
    if (countdownMs <= 0) this.phase = 'running';
    this.transformations = new TransformationController(level.allowedForms);
  }

  step(input: SessionInput, dt = FIXED_DT, clockDeltaMs = dt * 1000): SessionSnapshot {
    if (this.phase === 'countdown') {
      this.countdownRemainingMs = Math.max(0, this.countdownRemainingMs - clockDeltaMs);
      if (this.countdownRemainingMs === 0) this.phase = 'running';
      return this.snapshot();
    }
    if (this.phase !== 'running') return this.snapshot();

    if (input.transform) this.transformResult = this.transformations.request(input.transform, (form) => this.simulation.canApplyForm(form));
    else this.transformResult = null;
    if (this.transformations.update(dt * 1000, (form) => this.simulation.canApplyForm(form))) this.simulation.applyForm(this.transformations.current);
    else if (this.transformations.lastUpdateResult === 'rejected-space') this.transformResult = 'rejected-space';
    const simulationInput: SimulationInput = {
      moveX: input.moveX,
      moveY: input.moveY ?? 0,
      springHeld: input.springHeld && this.transformations.current === 'spring',
      springReleased: input.springReleased && this.transformations.current === 'spring',
      jumpPressed: input.actionPressed === true && (this.transformations.current === 'normal' || this.transformations.current === 'grip' || this.transformations.current === 'rubber'),
      gripHeld: input.springHeld && this.transformations.current === 'grip',
      rubberActionHeld: input.springHeld && this.transformations.current === 'rubber',
      magnetActionHeld: input.magnetActionHeld ?? ((input.springHeld || input.actionPressed === true) && this.transformations.current === 'magnet'),
      ropeActionHeld: input.springHeld && this.transformations.current === 'rope',
      ropeActionPressed: input.actionPressed === true && this.transformations.current === 'rope',
      stoneSmashPressed: input.actionPressed === true && this.transformations.current === 'stone',
    };
    this.formsUsed.add(this.transformations.current);
    const state = this.simulation.step(simulationInput, dt);
    if (state.health <= 0) {
      if (this.mode === 'endless') {
        this.phase = 'gameover';
        this.elapsedMs += clockDeltaMs;
        return this.snapshot();
      }
      this.simulation.resetPlayer();
      this.transformations.reset();
      this.phase = 'countdown';
      this.countdownRemainingMs = 3_000;
      this.elapsedMs = 0;
      this.transformResult = null;
      return this.snapshot();
    }
    const penalizedFall = state.safeReturn && (this.mode === 'campaign' || this.mode === 'timeTrial');
    const nextElapsedMs = this.elapsedMs + clockDeltaMs + (penalizedFall ? FALL_PENALTY_MS : 0);
    if (this.mode === 'training') {
      this.elapsedMs = nextElapsedMs;
      if (state.goal) this.phase = 'won';
      return this.snapshot();
    }
    if (this.mode === 'endless') {
      this.elapsedMs = nextElapsedMs;
      if (state.goal) this.phase = 'segmentComplete';
      return this.snapshot();
    }
    if (state.goal && nextElapsedMs <= this.level.timeLimitMs) {
      this.elapsedMs = nextElapsedMs;
      this.phase = 'won';
    } else if (nextElapsedMs >= this.level.timeLimitMs) {
      this.elapsedMs = this.level.timeLimitMs;
      this.phase = 'timeout';
    } else {
      this.elapsedMs = nextElapsedMs;
    }
    return this.snapshot();
  }

  togglePause(): void {
    if (this.mode === 'timeTrial') return;
    if (this.phase === 'running') this.phase = 'paused';
    else if (this.phase === 'paused') this.phase = 'running';
  }

  invalidate(reason: string): void {
    if (this.mode !== 'timeTrial' || (this.phase !== 'running' && this.phase !== 'countdown')) return;
    this.invalidReason = reason;
    this.phase = 'invalid';
  }

  rank(): Rank | null {
    return (this.mode === 'campaign' || this.mode === 'timeTrial') && this.phase === 'won' ? rankForTime(this.level, this.elapsedMs) : null;
  }

  snapshot(): SessionSnapshot {
    return {
      mode: this.mode,
      phase: this.phase,
      countdownMs: this.countdownRemainingMs,
      elapsedMs: this.elapsedMs,
      remainingMs: this.mode === 'training' || this.mode === 'endless' ? Number.POSITIVE_INFINITY : Math.max(0, this.level.timeLimitMs - this.elapsedMs),
      rank: this.rank(),
      form: this.transformations.current,
      targetForm: this.transformations.target,
      morphProgress: this.transformations.target ? 1 - this.transformations.transitionRemainingMs / this.transformations.transitionDurationMs : 1,
      cooldownsMs: Object.fromEntries(this.transformations.cooldowns),
      transformResult: this.transformResult,
      invalidReason: this.invalidReason,
      formsUsed: [...this.formsUsed],
      simulation: this.simulation.snapshot(),
    };
  }
}

export async function createSession(level: LevelDefinition, mode: GameMode = 'campaign', countdownMs = 3_000, initialHealth = 100): Promise<GameSession> {
  return new GameSession(level, await LevelSimulation.create(level, initialHealth), mode, countdownMs);
}

