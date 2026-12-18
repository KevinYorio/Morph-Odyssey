import type { LevelDefinition } from './types';

const base = {
  schemaVersion: 1 as const,
  worldId: 'w16',
  worldName: 'Galería Porosa',
  biome: 'porous-cave' as const,
  stage: 'learn' as const,
  spawn: { x: 1, y: 0.4 },
  damageEnabled: true,
  gaps: [],
  platforms: [],
  movingPlatforms: [],
  timedGates: [],
  hazards: [],
};

export const WORLD_16_LEVELS: LevelDefinition[] = [
  {
    ...base, id: 'w16-l01', name: 'Mineral poroso', stage: 'learn', unlocksForm: 'gas', allowedForms: ['normal', 'gas'],
    worldWidth: 32, goal: { x: 30, y: 1, width: 1.2, height: 2 }, timeLimitMs: 76_000,
    rankThresholdsMs: { 'S+': 15_000, S: 27_000, A: 41_000, B: 56_000, C: 68_000 },
    porousFilters: [
      { id: 'mica-filter', x: 6.2, y: 1.6, width: 1.2, height: 3.2 },
      { id: 'honeycomb-seam', x: 17.6, y: 1.8, width: 1.4, height: 3.6 },
    ],
    tutorial: 'Gas se dispersa y atraviesa los filtros minerales marcados. Los bloques sólidos siguen cerrados; vuelve a Natural en las cámaras amplias.',
    intendedRoute: ['gas:mica-filter', 'gas:honeycomb-seam', 'goal'], seed: 3601,
  },
  {
    ...base, id: 'w16-l02', name: 'Respiraderos', stage: 'mastery', unlocksForm: null, allowedForms: ['normal', 'gas', 'liquid', 'fire'],
    worldWidth: 49, goal: { x: 47, y: 1, width: 1.2, height: 2 }, timeLimitMs: 104_000,
    rankThresholdsMs: { 'S+': 36_000, S: 51_000, A: 68_000, B: 86_000, C: 97_000 },
    porousFilters: [
      { id: 'breath-screen', x: 5.5, y: 1.6, width: 1.2, height: 3.2 },
      { id: 'vent-mesh', x: 28.5, y: 1.8, width: 1.2, height: 3.6 },
    ],
    currents: [{ id: 'cross-vent', x: 14, y: 1.65, width: 7, height: 2.7, forceX: 2.4, forceY: 0.8, preferredForm: 'gas' }],
    hazards: [
      { id: 'drain-water', x: 22, y: 0.24, width: 1.6, height: 0.48, kind: 'water', damage: 4, intervalMs: 900 },
      { id: 'hot-vent', x: 42.5, y: 0.24, width: 1.6, height: 0.48, kind: 'heat', damage: 5, intervalMs: 900 },
    ],
    thermalSensors: [{ id: 'pilot-flame', x: 34, y: 0.48, width: 0.9, height: 0.9 }],
    thermalGates: [{ id: 'exhaust-shutter', x: 38.2, y: 1.6, width: 0.56, height: 3.2, sensorId: 'pilot-flame' }],
    tutorial: 'El respiradero empuja Gas con fuerza. Líquido atraviesa el drenaje húmedo; Fuego activa el piloto y resiste el escape caliente.',
    intendedRoute: ['gas:breath-screen', 'gas:cross-vent', 'liquid:drain-water', 'gas:vent-mesh', 'fire:pilot-flame', 'fire:exhaust-shutter', 'fire:hot-vent', 'goal'], seed: 3602,
  },
  {
    ...base, id: 'w16-l03', name: 'Corazón del núcleo', stage: 'finale', unlocksForm: null, allowedForms: ['normal', 'gas', 'stone', 'fire', 'magnet', 'balloon'],
    worldWidth: 57, goal: { x: 55, y: 6.5, width: 1.2, height: 13 }, timeLimitMs: 124_000,
    rankThresholdsMs: { 'S+': 49_000, S: 68_000, A: 87_000, B: 104_000, C: 116_000 },
    porousFilters: [{ id: 'core-sieve', x: 5.8, y: 1.7, width: 1.3, height: 3.4 }],
    crackedFloors: [{ id: 'basalt-crust', x: 13.6, y: 0.32, width: 2.8, height: 0.28, requiredForm: 'stone' }],
    iceBlocks: [{ id: 'frosted-valve', x: 20.4, y: 0.82, width: 1.4, height: 1.64 }],
    thermalSensors: [{ id: 'reactor-sensor', x: 24.5, y: 0.5, width: 0.9, height: 1 }],
    thermalGates: [{ id: 'core-seal', x: 28.8, y: 1.7, width: 0.6, height: 3.4, sensorId: 'reactor-sensor' }],
    magneticObjects: [{ id: 'iron-heart', x: 35, y: 1.55, width: 1.5, height: 1.5, polarity: 1, range: 4.8, strength: 3.4 }],
    currents: [{ id: 'escape-flue', x: 45, y: 1.9, width: 8, height: 3.8, forceX: 1.1, forceY: 8.5, preferredForm: 'balloon' }],
    hazards: [{ id: 'settling-rock', x: 41, y: 0.22, width: 1.5, height: 0.44, kind: 'impact', damage: 18, intervalMs: 800 }],
    tutorial: 'Gas cruza la criba; Piedra abre la costra; Fuego derrite la válvula y energiza el sello. Imán evita el núcleo metálico y Globo toma el respiradero de salida.',
    intendedRoute: ['gas:core-sieve', 'stone:basalt-crust', 'fire:frosted-valve', 'fire:reactor-sensor', 'fire:core-seal', 'magnet:iron-heart', 'stone:settling-rock', 'balloon:escape-flue', 'goal'], seed: 3603,
  },
];
