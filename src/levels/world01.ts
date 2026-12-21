import type { LevelDefinition } from './types';

const common = {
  schemaVersion: 1 as const,
  worldId: 'w01',
  worldName: 'Bosque Bio',
  stage: 'learn' as const,
  biome: 'bio-forest' as const,
  unlocksForm: 'spring' as const,
  allowedForms: ['normal', 'spring'] as LevelDefinition['allowedForms'],
  spawn: { x: 1, y: 0.48 },
  damageEnabled: false,
};

export const WORLD_01_LEVELS: LevelDefinition[] = [
  {
    ...common,
    id: 'w01-l01',
    name: 'Primer brote',
    stage: 'learn',
    worldWidth: 20,
    goal: { x: 17.4, y: 1.05, width: 0.7, height: 2.1 },
    timeLimitMs: 50_000,
    rankThresholdsMs: { 'S+': 18_000, S: 24_000, A: 30_000, B: 36_000, C: 44_000 },
    platforms: [
      { id: 'root-step-a', x: 4.5, y: 0.8, width: 1.1, height: 1.6, material: 'root' },
      { id: 'root-step-b', x: 8.4, y: 1.05, width: 1.2, height: 2.1, material: 'moss' },
      { id: 'root-step-c', x: 12.1, y: 0.72, width: 1.3, height: 1.44, material: 'living' },
    ],
    gaps: [],
    movingPlatforms: [],
    timedGates: [],
    tutorial: 'Muévete con A/D. Pulsa Espacio para un salto corto. Para las repisas, cambia a Resorte con E, mantén Espacio y suéltalo.',
    intendedRoute: ['unlock:spring', 'charge-and-release:spring', 'clear:root-step-a', 'clear:root-step-b', 'clear:root-step-c', 'goal'],
    seed: 101,
  },
  {
    ...common,
    id: 'w01-l02',
    name: 'Raíces escalonadas',
    stage: 'mastery',
    worldWidth: 31,
    goal: { x: 28.4, y: 1.05, width: 0.7, height: 2.1 },
    timeLimitMs: 82_000,
    rankThresholdsMs: { 'S+': 34_000, S: 42_000, A: 51_000, B: 62_000, C: 73_000 },
    platforms: [
      { id: 'root-stair-a', x: 4.2, y: 0.72, width: 1.0, height: 1.44, material: 'root' },
      { id: 'root-stair-b', x: 19.0, y: 0.92, width: 1.15, height: 1.84, material: 'moss' },
      { id: 'root-stair-c', x: 22.8, y: 0.92, width: 1.15, height: 1.84, material: 'living' },
      { id: 'root-stair-d', x: 26.0, y: 0.62, width: 1.0, height: 1.24, material: 'root' },
    ],
    gaps: [{ startX: 8.7, endX: 17.9 }],
    movingPlatforms: [
      {
        id: 'glow-moss-lift', x: 12.0, y: 1.85, width: 4.0, height: 0.34,
        motion: { axis: 'x', distance: 2.0, periodSeconds: 7.2, phase: 0.52 },
      },
    ],
    timedGates: [],
    tutorial: 'El vacío corta las raíces. Salta al musgo móvil, cruza cuando se acerque al otro lado y vuelve a cargar.',
    intendedRoute: ['charge-variable:spring', 'clear:root-stair-a', 'clear:root-stair-b', 'land:glow-moss-lift', 'ride:glow-moss-lift', 'jump-to-safe-ground', 'clear:root-stair-c', 'clear:root-stair-d', 'goal'],
    seed: 202,
  },
  {
    ...common,
    id: 'w01-l03',
    name: 'Copa luminosa',
    stage: 'finale',
    worldWidth: 29,
    goal: { x: 26.2, y: 1.05, width: 0.8, height: 2.1 },
    timeLimitMs: 82_000,
    rankThresholdsMs: { 'S+': 34_000, S: 42_000, A: 50_000, B: 60_000, C: 72_000 },
    platforms: [
      { id: 'canopy-root-a', x: 4.3, y: 0.78, width: 1.05, height: 1.56, material: 'root' },
      { id: 'canopy-root-b', x: 8.2, y: 1.0, width: 1.15, height: 2.0, material: 'moss' },
      { id: 'canopy-root-c', x: 16.7, y: 0.8, width: 1.1, height: 1.6, material: 'living' },
      { id: 'canopy-root-d', x: 21.2, y: 1.05, width: 1.15, height: 2.1, material: 'root' },
    ],
    gaps: [],
    movingPlatforms: [
      {
        id: 'canopy-step', x: 12.3, y: 1.85, width: 2.1, height: 0.32,
        motion: { axis: 'x', distance: 2.1, periodSeconds: 5.2, phase: 0.55 },
      },
    ],
    timedGates: [
      { id: 'pollen-door', x: 24.0, y: 2.0, width: 0.72, height: 4.0, periodSeconds: 4.2, openSeconds: 1.65, phase: 0.8 },
    ],
    tutorial: 'Encadena saltos por las raíces, espera la abertura de polen y llega a la copa antes de que cierre.',
    intendedRoute: ['sequence:spring', 'clear:canopy-root-a', 'clear:canopy-root-b', 'land:canopy-step', 'clear:canopy-root-c', 'pass:pollen-door-open-window', 'clear:canopy-root-d', 'goal'],
    seed: 303,
  },
];
