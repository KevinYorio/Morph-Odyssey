import type { LevelDefinition } from './types';

const base = {
  schemaVersion: 1 as const,
  worldId: 'w06',
  worldName: 'Alturas del Viento',
  biome: 'wind-highlands' as const,
  stage: 'learn' as const,
  spawn: { x: 1, y: 0.38 },
  damageEnabled: true,
  gaps: [],
  movingPlatforms: [],
  timedGates: [],
};

export const WORLD_06_LEVELS: LevelDefinition[] = [
  {
    ...base, id: 'w06-l01', name: 'Primer aliento', stage: 'learn', unlocksForm: 'balloon', allowedForms: ['normal', 'balloon'],
    worldWidth: 24, goal: { x: 22, y: 0.8, width: 1.2, height: 1.4 }, timeLimitMs: 22_500,
    rankThresholdsMs: { 'S+': 12_000, S: 14_000, A: 16_000, B: 18_000, C: 20_000 },
    gaps: [{ startX: 4.6, endX: 10.2 }, { startX: 12.0, endX: 17.3 }],
    platforms: [
      { id: 'first-spire-a', x: 7.2, y: 2.9, width: 1, height: 5.8, material: 'root' },
      { id: 'wind-canopy-a', x: 10.4, y: 12, width: 4.4, height: .6, material: 'moss' },
      { id: 'first-spire-b', x: 14.4, y: 3.2, width: 1, height: 6.4, material: 'living' },
      { id: 'wind-canopy-b', x: 18.2, y: 13, width: 4, height: .6, material: 'moss' },
    ],
    tutorial: 'El suelo se corta en dos tramos. Globo sube al mantener arriba; usa abajo para perder altura y aterrizar en la puerta de raíces.',
    intendedRoute: ['approach:gap-a:normal', 'transform:balloon', 'rise:spire-a', 'thread:upper-air-corridor', 'land:middle-shelf', 'transform:normal', 'approach:gap-b', 'transform:balloon', 'rise:spire-b', 'drift:goal'], seed: 1601,
  },
  {
    ...base, id: 'w06-l02', name: 'Viento entre agujas', stage: 'mastery', unlocksForm: null, allowedForms: ['normal', 'balloon'],
    worldWidth: 30, goal: { x: 28, y: 0.8, width: 1.2, height: 1.4 }, timeLimitMs: 21_000,
    rankThresholdsMs: { 'S+': 10_000, S: 12_000, A: 14_500, B: 16_500, C: 19_000 },
    platforms: [
      { id: 'needle-a', x: 6.5, y: 1.6, width: 1.1, height: 3.2, material: 'root' },
      { id: 'needle-canopy-a', x: 10.3, y: 12, width: 4.8, height: .58, material: 'moss' },
      { id: 'needle-b', x: 13.2, y: 1.6, width: 1.1, height: 3.2, material: 'living' },
      { id: 'needle-canopy-b', x: 17.2, y: 13, width: 4.2, height: .58, material: 'moss' },
      { id: 'needle-c', x: 21, y: 1.6, width: 1.1, height: 3.2, material: 'root' },
    ],
    currents: [
      { id: 'ridge-gust-a', x: 4.5, y: 2.3, width: 5, height: 4.2, forceX: 3.2, forceY: 1.2 },
      { id: 'ridge-gust-b', x: 12, y: 4, width: 4.5, height: 3.2, forceX: 2.8, forceY: 0.5 },
      { id: 'ridge-gust-c', x: 21, y: 2.5, width: 5, height: 4.5, forceX: 2.6, forceY: 1.4 },
    ],
    tutorial: 'Globo sube al mantener arriba y baja con abajo. Las ráfagas laterales desvían el paso entre agujas.',
    intendedRoute: ['float:needle-a', 'read:ridge-gust-a', 'drift:needle-b', 'read:ridge-gust-b', 'clear:needle-c', 'goal'], seed: 1702,
  },
  {
    ...base, id: 'w06-l03', name: 'Cresta cambiante', stage: 'finale', unlocksForm: null, allowedForms: ['normal', 'balloon'],
    worldWidth: 36, goal: { x: 34, y: 0.8, width: 1.2, height: 1.4 }, timeLimitMs: 23_500,
    rankThresholdsMs: { 'S+': 12_000, S: 14_500, A: 16_500, B: 19_000, C: 21_500 },
    platforms: [
      { id: 'crest-wall-a', x: 10.5, y: 3.4, width: 1.2, height: 6.8, material: 'root' },
      { id: 'crest-canopy-a', x: 15.0, y: 12, width: 5.2, height: .64, material: 'moss' },
      { id: 'crest-wall-b', x: 23, y: 4.1, width: 1.2, height: 8.2, material: 'root' },
      { id: 'crest-canopy-b', x: 28.5, y: 13.4, width: 6, height: .64, material: 'living' },
    ],
    currents: [
      { id: 'crest-gust-up', x: 8.5, y: 2.8, width: 4.4, height: 4.5, forceX: 2.4, forceY: 1.8 },
      { id: 'crest-gust-cross', x: 18, y: 4.4, width: 7, height: 3.2, forceX: 3.2, forceY: -0.3 },
      { id: 'crest-gust-lift', x: 29, y: 2.8, width: 5, height: 5.2, forceX: 2.4, forceY: 1.5 },
    ],
    hazards: [
      { id: 'crest-spines', x: 16.5, y: 0.25, width: 2.5, height: 0.5, kind: 'impact', damage: 16, intervalMs: 800 },
    ],
    tutorial: 'Sube entre las agujas, inclina el avance contra el viento y baja con abajo antes de llegar a la puerta.',
    intendedRoute: ['rise:crest-wall-a', 'ride:crest-gust-up', 'cross:crest-gust-cross', 'avoid:crest-spines', 'ride:crest-gust-lift', 'goal'], seed: 1803,
  },
];
