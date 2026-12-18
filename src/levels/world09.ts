import type { LevelDefinition } from './types';

const base = {
  schemaVersion: 1 as const,
  worldId: 'w09',
  worldName: 'Mar de Dunas',
  biome: 'sand-dunes' as const,
  stage: 'learn' as const,
  spawn: { x: 1, y: 0.4 },
  damageEnabled: true,
  gaps: [],
  platforms: [],
  movingPlatforms: [],
  timedGates: [],
  hazards: [],
  ramps: [],
};

export const WORLD_09_LEVELS: LevelDefinition[] = [
  {
    ...base, id: 'w09-l01', name: 'Duna veloz', stage: 'learn', unlocksForm: 'ball', allowedForms: ['normal', 'ball'],
    worldWidth: 24, goal: { x: 22, y: 2.5, width: 1.2, height: 7 }, timeLimitMs: 64_000,
    rankThresholdsMs: { 'S+': 18_000, S: 29_000, A: 40_000, B: 51_000, C: 59_000 },
    ramps: [
      { id: 'windward-dune', x: 7, y: 0.9, width: 8, height: 1.8, direction: 'up-right', material: 'moss' },
      { id: 'sweeping-drop', x: 14, y: 0.9, width: 6, height: 1.8, direction: 'down-right', material: 'living' },
      { id: 'last-rise', x: 20, y: 0.9, width: 6, height: 1.8, direction: 'up-right', material: 'root' },
    ],
    tutorial: 'Bola acelera cuesta abajo y conserva inercia. Cambia dirección con tiempo: a velocidad alta cuesta frenar.',
    intendedRoute: ['transform:ball', 'build-speed:windward-dune', 'steer:sweeping-drop', 'slow:last-rise', 'goal'], seed: 2501,
  },
  {
    ...base, id: 'w09-l02', name: 'Túneles de arena', stage: 'mastery', unlocksForm: null, allowedForms: ['normal', 'ball', 'mini', 'sheet'],
    worldWidth: 31, goal: { x: 29, y: 2, width: 1.2, height: 7 }, timeLimitMs: 82_000,
    rankThresholdsMs: { 'S+': 34_000, S: 46_000, A: 57_000, B: 67_000, C: 76_000 },
    ramps: [
      { id: 'tunnel-entry-ramp', x: 7.5, y: 0.8, width: 7, height: 1.6, direction: 'up-right', material: 'moss' },
      { id: 'tunnel-exit-ramp', x: 27, y: 0.85, width: 7, height: 1.7, direction: 'up-right', material: 'living' },
    ],
    platforms: [
      { id: 'sand-tunnel-low', x: 14, y: 1.28, width: 3.8, height: 0.48, material: 'root', passage: 'low-ceiling' },
      { id: 'sand-tunnel-flat', x: 20, y: 1.18, width: 3.4, height: 0.44, material: 'moss', passage: 'flat-slot' },
    ],
    tutorial: 'Usa Bola para tomar velocidad, Miniatura bajo el túnel bajo y Lámina bajo la galería plana; vuelve a rodar al salir.',
    intendedRoute: ['roll:tunnel-entry-ramp', 'mini:sand-tunnel-low', 'sheet:sand-tunnel-flat', 'roll:tunnel-exit-ramp', 'goal'], seed: 2602,
  },
  {
    ...base, id: 'w09-l03', name: 'Frente de arena', stage: 'finale', unlocksForm: null, allowedForms: ['normal', 'ball', 'spring', 'rubber'],
    worldWidth: 34, goal: { x: 32, y: 2.3, width: 1.2, height: 7 }, timeLimitMs: 94_000,
    rankThresholdsMs: { 'S+': 37_000, S: 51_000, A: 65_000, B: 78_000, C: 88_000 },
    ramps: [
      { id: 'front-ridge-a', x: 7.5, y: 0.9, width: 8, height: 1.8, direction: 'up-right', material: 'moss' },
      { id: 'front-ridge-b', x: 15.5, y: 0.9, width: 8, height: 1.8, direction: 'down-right', material: 'living' },
      { id: 'front-ridge-c', x: 23.5, y: 0.9, width: 8, height: 1.8, direction: 'up-right', material: 'root' },
    ],
    movingPlatforms: [
      { id: 'advancing-sand-front', x: -3, y: 4.3, width: 1.2, height: 8.6, motion: { axis: 'x', distance: 36, periodSeconds: 48, phase: 0, mode: 'advance', direction: 1 } },
    ],
    platforms: [
      { id: 'rebound-pad', x: 21.5, y: 0.16, width: 2.6, height: 0.32, material: 'moss', elastic: true },
      { id: 'spring-launch', x: 30, y: 0.48, width: 1.2, height: 0.96, material: 'root' },
    ],
    tutorial: 'El frente de arena avanza desde atrás. Mantén velocidad en las crestas; Goma permite rebotar al aterrizar y Resorte corrige una pérdida de altura.',
    intendedRoute: ['race:advancing-sand-front', 'roll:front-ridge-a', 'rebound:front-ridge-b:rubber', 'charge:front-ridge-c:spring', 'goal'], seed: 2703,
  },
];
