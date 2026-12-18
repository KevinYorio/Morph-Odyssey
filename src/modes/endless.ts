import { CAMPAIGN_LEVELS } from '../levels';
import type { FormId, LevelDefinition } from '../levels/types';

export interface SegmentPort {
  kind: 'safe-respawn';
  facing: 'right';
  heightBand: 'ground';
  safeForms: FormId[];
}

export interface EndlessSegment {
  level: LevelDefinition;
  seed: number;
  index: number;
  templateId: string;
  requiredForms: FormId[];
  entry: SegmentPort;
  exit: SegmentPort;
  difficulty: number;
}

const FORM_ORDER: FormId[] = ['normal', 'spring', 'mini', 'sheet', 'stone', 'liquid', 'balloon', 'grip', 'rubber', 'ball', 'ice', 'fire', 'glider', 'magnet', 'spark', 'giant', 'gas', 'rope', 'parachute', 'split'];
const PORT: SegmentPort = { kind: 'safe-respawn', facing: 'right', heightBand: 'ground', safeForms: ['normal'] };

// These campaign routes rely on long stationary climbs, waits, or very slow ball movement.
// They remain valid campaign levels but are omitted from the faster endless threat loop.
export const ENDLESS_SLOW_TEMPLATES = new Set(['w07-l01', 'w07-l02', 'w08-l02', 'w09-l03', 'w12-l02', 'w13-l03']);

function routeForms(level: LevelDefinition): FormId[] {
  return level.allowedForms.filter((form) => form !== 'normal' && level.intendedRoute.some((step) => step.split(':').includes(form)));
}

function makeFallbackLevel(seed: number): LevelDefinition {
  return {
    schemaVersion: 1, id: 'endless-fallback', worldId: 'endless', worldName: 'Supervivencia', name: 'Llanura de brotes',
    stage: 'learn', biome: 'bio-forest', unlocksForm: null, allowedForms: ['normal'], spawn: { x: 1, y: 0.48 },
    goal: { x: 20.4, y: 1.05, width: 0.8, height: 2.1 }, worldWidth: 23, timeLimitMs: 50_000,
    rankThresholdsMs: { 'S+': 18_000, S: 24_000, A: 30_000, B: 36_000, C: 44_000 }, damageEnabled: true,
    platforms: [], gaps: [], movingPlatforms: [], timedGates: [], tutorial: 'Avanza antes de que la marea alcance el camino.',
    intendedRoute: ['survive:environmental-front', 'goal'], seed,
  };
}

function randomFor(seed: number, index: number): () => number {
  let state = (seed ^ Math.imul(index + 1, 0x9e3779b9)) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function normalizeEndlessSeed(seed: number): number {
  const normalized = Math.abs(Math.trunc(Number.isFinite(seed) ? seed : 1)) % 2_147_483_646;
  return normalized + 1;
}

export function generateEndlessSegment(seedInput: number, index: number, unlockedInput: readonly FormId[], previousTemplateId?: string): EndlessSegment {
  const seed = normalizeEndlessSeed(seedInput);
  const segmentIndex = Math.max(0, Math.floor(index));
  const unlocked = FORM_ORDER.filter((form) => form === 'normal' || unlockedInput.includes(form));
  const available = new Set(unlocked);
  let candidates = CAMPAIGN_LEVELS.map((level) => ({ level, requiredForms: routeForms(level) }))
    .filter(({ level, requiredForms }) => !ENDLESS_SLOW_TEMPLATES.has(level.id)
      && level.allowedForms.every((form) => available.has(form)) && requiredForms.every((form) => available.has(form)));
  if (previousTemplateId && candidates.length > 1) candidates = candidates.filter(({ level }) => level.id !== previousTemplateId);
  const random = randomFor(seed, segmentIndex);
  const rampLimit = Math.min(candidates.length, 1 + Math.floor(segmentIndex / 2));
  const pool = candidates.slice(0, Math.max(1, rampLimit));
  const selected = pool.length ? pool[Math.floor(random() * pool.length)]! : null;
  const template = selected?.level ?? makeFallbackLevel(seed);
  const requiredForms = selected?.requiredForms ?? [];
  const difficulty = segmentIndex + 1;
  const frontSpeed = Math.min(1.75, 1.1 + segmentIndex * 0.012);
  const frontDistance = selected ? 28 : 18;
  const level: LevelDefinition = {
    ...structuredClone(template),
    id: `endless-${seed}-${String(segmentIndex + 1).padStart(3, '0')}`,
    worldId: 'endless',
    worldName: 'Supervivencia',
    name: `Tramo ${segmentIndex + 1} · ${template.name}`,
    unlocksForm: null,
    allowedForms: unlocked,
    damageEnabled: true,
    environmentalFront: { startX: template.spawn.x - frontDistance, speed: frontSpeed },
    seed: Math.max(1, (seed + segmentIndex * 7919) % 2_147_483_647),
  };
  const segment: EndlessSegment = {
    level,
    seed,
    index: segmentIndex,
    templateId: selected?.level.id ?? 'endless-fallback',
    requiredForms,
    entry: structuredClone(PORT),
    exit: structuredClone(PORT),
    difficulty,
  };
  const errors = validateEndlessSegment(segment, unlocked);
  if (errors.length) throw new Error(`Tramo infinito invÃ¡lido: ${errors.join('; ')}`);
  return segment;
}

export function validateEndlessSegment(segment: EndlessSegment, unlockedForms: readonly FormId[]): string[] {
  const errors: string[] = [];
  if (segment.entry.kind !== segment.exit.kind || segment.entry.facing !== segment.exit.facing || segment.entry.heightBand !== segment.exit.heightBand) errors.push('puertos de entrada y salida incompatibles');
  if (!segment.entry.safeForms.every((form) => segment.exit.safeForms.includes(form))) errors.push('la salida no ofrece forma segura para la entrada siguiente');
  if (segment.entry.safeForms.some((form) => !unlockedForms.includes(form))) errors.push('puerto requiere una forma bloqueada');
  if (segment.level.allowedForms.some((form) => !unlockedForms.includes(form))) errors.push('nivel exige una forma bloqueada');
  if (segment.requiredForms.some((form) => !segment.level.allowedForms.includes(form))) errors.push('ruta exige una forma no disponible');
  if (!segment.level.environmentalFront || segment.level.environmentalFront.speed <= 0 || segment.level.environmentalFront.startX >= segment.level.spawn.x) errors.push('amenaza no comienza detrÃ¡s del punto de entrada');
  if (segment.level.goal.x <= segment.level.spawn.x || segment.level.goal.x > segment.level.worldWidth) errors.push('meta incompatible con el puerto de salida');
  if (!segment.level.allowedForms.includes('normal')) errors.push('falta forma segura natural');
  return errors;
}

export function unlockedFormsFromCompletedLevels(completedLevels: readonly string[]): FormId[] {
  const completed = new Set(completedLevels);
  const forms = new Set<FormId>(['normal']);
  for (const level of CAMPAIGN_LEVELS) if (completed.has(level.id) && level.unlocksForm) forms.add(level.unlocksForm);
  return FORM_ORDER.filter((form) => forms.has(form));
}
