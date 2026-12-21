import type { FormId } from '../levels/types';

export type TransformResult = 'started' | 'rejected-locked' | 'rejected-cooldown' | 'rejected-space' | 'busy' | 'unchanged';
export const MORPH_DURATION_MS = 100;
export const FORM_NAMES: Record<FormId, string> = {
  normal: 'Natural', spring: 'Resorte', mini: 'Miniatura', sheet: 'Lámina', stone: 'Piedra',
  liquid: 'Líquido', balloon: 'Globo', grip: 'Garra', rubber: 'Goma', ball: 'Bola', ice: 'Hielo',
  fire: 'Fuego', glider: 'Planeador', magnet: 'Imán', spark: 'Electricidad', giant: 'Gigante',
  gas: 'Gas', rope: 'Cuerda', parachute: 'Paracaídas', split: 'División',
};

export interface FormSpec {
  id: FormId;
  cooldownMs: number;
  visualScaleX: number;
  visualScaleY: number;
}

export const FORMS: Record<FormId, FormSpec> = {
  normal: { id: 'normal', cooldownMs: 0, visualScaleX: 1, visualScaleY: 1 },
  spring: { id: 'spring', cooldownMs: 350, visualScaleX: 1.08, visualScaleY: 1.18 },
  mini: { id: 'mini', cooldownMs: 250, visualScaleX: 0.68, visualScaleY: 0.68 },
  sheet: { id: 'sheet', cooldownMs: 300, visualScaleX: 1.1, visualScaleY: 0.48 },
  stone: { id: 'stone', cooldownMs: 500, visualScaleX: 1.16, visualScaleY: 1.16 },
  liquid: { id: 'liquid', cooldownMs: 400, visualScaleX: 1.0, visualScaleY: 0.68 },
  balloon: { id: 'balloon', cooldownMs: 500, visualScaleX: 0.92, visualScaleY: 1.28 },
  grip: { id: 'grip', cooldownMs: 350, visualScaleX: 1.08, visualScaleY: 0.92 },
  rubber: { id: 'rubber', cooldownMs: 400, visualScaleX: 1.02, visualScaleY: 1.02 },
  ball: { id: 'ball', cooldownMs: 400, visualScaleX: 1.0, visualScaleY: 1.0 },
  ice: { id: 'ice', cooldownMs: 500, visualScaleX: 0.98, visualScaleY: 1.03 },
  fire: { id: 'fire', cooldownMs: 500, visualScaleX: 1.0, visualScaleY: 1.06 },
  glider: { id: 'glider', cooldownMs: 450, visualScaleX: 1.34, visualScaleY: 0.76 },
  magnet: { id: 'magnet', cooldownMs: 500, visualScaleX: 1.08, visualScaleY: 1.04 },
  spark: { id: 'spark', cooldownMs: 500, visualScaleX: 0.98, visualScaleY: 1.06 },
  giant: { id: 'giant', cooldownMs: 650, visualScaleX: 1.72, visualScaleY: 1.64 },
  gas: { id: 'gas', cooldownMs: 500, visualScaleX: 1.18, visualScaleY: 1.04 },
  rope: { id: 'rope', cooldownMs: 400, visualScaleX: 1.12, visualScaleY: 0.82 },
  parachute: { id: 'parachute', cooldownMs: 400, visualScaleX: 0.92, visualScaleY: 0.86 },
  split: { id: 'split', cooldownMs: 600, visualScaleX: 0.96, visualScaleY: 0.96 },
};

export class TransformationController {
  current: FormId = 'normal';
  target: FormId | null = null;
  transitionRemainingMs = 0;
  lastUpdateResult: 'none' | 'applied' | 'rejected-space' = 'none';
  readonly cooldowns = new Map<FormId, number>();
  readonly transitionDurationMs = MORPH_DURATION_MS;

  constructor(readonly allowedForms: FormId[]) {
    if (!allowedForms.includes('normal')) throw new Error('El estado natural debe estar disponible.');
  }

  reset(): void {
    this.current = 'normal';
    this.target = null;
    this.transitionRemainingMs = 0;
    this.cooldowns.clear();
    this.lastUpdateResult = 'none';
  }

  update(dtMs: number, canApply: (form: FormId) => boolean = () => true): boolean {
    this.lastUpdateResult = 'none';
    for (const [form, remaining] of this.cooldowns) {
      const next = Math.max(0, remaining - dtMs);
      if (next === 0) this.cooldowns.delete(form);
      else this.cooldowns.set(form, next);
    }
    if (!this.target) return false;
    this.transitionRemainingMs = Math.max(0, this.transitionRemainingMs - dtMs);
    if (this.transitionRemainingMs > 0) return false;
    if (!canApply(this.target)) {
      this.target = null;
      this.lastUpdateResult = 'rejected-space';
      return false;
    }
    const previous = this.current;
    this.current = this.target;
    this.target = null;
    this.cooldowns.set(previous, FORMS[previous].cooldownMs);
    this.lastUpdateResult = 'applied';
    return true;
  }

  request(action: 'previous' | 'next' | 'normal', canApply: (form: FormId) => boolean = () => true): TransformResult {
    if (this.target) return 'busy';
    if (action === 'normal') {
      if (this.current === 'normal') return 'unchanged';
      return this.begin('normal', canApply);
    }
    const currentIndex = this.allowedForms.indexOf(this.current);
    const direction = action === 'next' ? 1 : -1;
    for (let offset = 1; offset < this.allowedForms.length; offset += 1) {
      const candidate = this.allowedForms[(currentIndex + direction * offset + this.allowedForms.length * 2) % this.allowedForms.length];
      if (!candidate || candidate === this.current) continue;
      return this.begin(candidate, canApply);
    }
    return 'unchanged';
  }

  private begin(candidate: FormId, canApply: (form: FormId) => boolean): TransformResult {
    if (!this.allowedForms.includes(candidate)) return 'rejected-locked';
    if (this.cooldowns.has(candidate)) return 'rejected-cooldown';
    if (!canApply(candidate)) return 'rejected-space';
    this.target = candidate;
    this.transitionRemainingMs = this.transitionDurationMs;
    return 'started';
  }
}
