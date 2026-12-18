import type { LevelDefinition } from './types';

const base = {
  schemaVersion: 1 as const,
  worldId: 'w11',
  worldName: 'Caldera Viva',
  biome: 'volcano' as const,
  stage: 'learn' as const,
  spawn: { x: 1, y: 0.4 },
  damageEnabled: true,
  gaps: [],
  platforms: [],
  movingPlatforms: [],
  timedGates: [],
  hazards: [],
};

export const WORLD_11_LEVELS: LevelDefinition[] = [
  {
    ...base, id: 'w11-l01', name: 'Horno natural', stage: 'learn', unlocksForm: 'fire', allowedForms: ['normal', 'fire'],
    worldWidth: 25, goal: { x: 23, y: 1.05, width: 1, height: 2.1 }, timeLimitMs: 67_000,
    rankThresholdsMs: { 'S+': 20_000, S: 31_000, A: 43_000, B: 55_000, C: 62_000 },
    iceBlocks: [{ id: 'frosted-sluice', x: 6.2, y: 0.9, width: 1.4, height: 1.8 }],
    thermalSensors: [{ id: 'kiln-sensor', x: 11.3, y: 0.42, width: 0.9, height: 0.78 }],
    thermalGates: [{ id: 'kiln-door', sensorId: 'kiln-sensor', x: 17, y: 1.7, width: 0.85, height: 3.4 }],
    hazards: [
      { id: 'splash-trench', x: 14, y: 0.22, width: 1.1, height: 0.44, kind: 'water', damage: 12, intervalMs: 700 },
      { id: 'kiln-floor', x: 20.5, y: 0.22, width: 1.1, height: 0.44, kind: 'heat', damage: 12, intervalMs: 700 },
    ],
    tutorial: 'Fuego derrite los bloques de hielo, activa sensores térmicos y resiste el calor. El agua le hace el doble de daño.',
    intendedRoute: ['fire:frosted-sluice', 'fire:kiln-sensor', 'cross:kiln-door', 'fire:splash-trench', 'fire:kiln-floor', 'goal'], seed: 3101,
  },
  {
    ...base, id: 'w11-l02', name: 'Choque térmico', stage: 'mastery', unlocksForm: null, allowedForms: ['normal', 'ice', 'fire', 'stone'],
    worldWidth: 31, goal: { x: 29, y: 1.05, width: 1, height: 2.1 }, timeLimitMs: 82_000,
    rankThresholdsMs: { 'S+': 26_000, S: 39_000, A: 53_000, B: 67_000, C: 76_000 },
    gaps: [{ startX: 6.4, endX: 8.8 }],
    wetSurfaces: [{ id: 'steam-span', x: 7.6, y: -0.06, width: 3.4, height: 0.12 }],
    iceBlocks: [{ id: 'cold-lock', x: 13.2, y: 0.9, width: 1.4, height: 1.8 }],
    thermalSensors: [{ id: 'pressure-sensor', x: 17.2, y: 0.42, width: 0.9, height: 0.78 }],
    thermalGates: [{ id: 'pressure-gate', sensorId: 'pressure-sensor', x: 20.4, y: 1.7, width: 0.85, height: 3.4 }],
    hazards: [{ id: 'falling-basalt', x: 24, y: 0.22, width: 1.2, height: 0.44, kind: 'impact', damage: 20, intervalMs: 700 }],
    tutorial: 'Hielo mantiene firme el puente húmedo; Fuego abre el paso sellado; Piedra atraviesa el campo de impacto.',
    intendedRoute: ['ice:steam-span', 'fire:cold-lock', 'fire:pressure-sensor', 'cross:pressure-gate', 'stone:falling-basalt', 'goal'], seed: 3102,
  },
  {
    ...base, id: 'w11-l03', name: 'Erupción', stage: 'finale', unlocksForm: null, allowedForms: ['normal', 'fire', 'balloon', 'spring', 'ball'],
    worldWidth: 36, goal: { x: 34, y: 2.2, width: 1.2, height: 5.5 }, timeLimitMs: 94_000,
    rankThresholdsMs: { 'S+': 35_000, S: 49_000, A: 63_000, B: 77_000, C: 87_000 },
    hazards: [{ id: 'lava-runoff', x: 5.2, y: 0.22, width: 1.5, height: 0.44, kind: 'heat', damage: 18, intervalMs: 700 }],
    platforms: [{ id: 'basalt-pillar', x: 11.2, y: 1.35, width: 1.2, height: 2.7, material: 'root' }],
    currents: [{ id: 'eruption-column', x: 17, y: 2.8, width: 3.4, height: 5.4, forceX: 0.5, forceY: 3.4 }],
    ramps: [{ id: 'cinder-slope', x: 26, y: 0.9, width: 4.8, height: 1.8, direction: 'up-right', material: 'moss' }],
    tutorial: 'Fuego cruza la colada, Resorte alcanza la columna, Globo aprovecha la corriente ascendente y Bola rueda por la ceniza.',
    intendedRoute: ['fire:lava-runoff', 'spring:basalt-pillar', 'balloon:eruption-column', 'ball:cinder-slope', 'goal'], seed: 3103,
  },
];
