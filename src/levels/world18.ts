import type { LevelDefinition } from './types';

const base = {
  schemaVersion: 1 as const,
  worldId: 'w18',
  worldName: 'Vacío Fracturado',
  biome: 'fractured-void' as const,
  stage: 'learn' as const,
  spawn: { x: 1, y: 13 },
  damageEnabled: true,
  gaps: [],
  platforms: [],
  movingPlatforms: [],
  timedGates: [],
  hazards: [],
};

export const WORLD_18_LEVELS: LevelDefinition[] = [
  {
    ...base, id: 'w18-l01', name: 'Descenso imposible', stage: 'learn', unlocksForm: 'parachute', allowedForms: ['normal', 'parachute'],
    worldWidth: 34, goal: { x: 32, y: 1.15, width: 1.2, height: 2.3 }, timeLimitMs: 112_000,
    rankThresholdsMs: { 'S+': 42_000, S: 58_000, A: 76_000, B: 93_000, C: 104_000 },
    gravityZones: [
      { id: 'shear-drop', x: 10, y: 9, width: 14, height: 18, gravityScale: 1.65, preferredForm: 'parachute' },
      { id: 'landing-drift', x: 26, y: 3.7, width: 9, height: 7, gravityScale: 0.55, preferredForm: 'parachute' },
    ],
    tutorial: 'Paracaídas limita la caída y el avance lateral. Corrige poco a poco para atravesar la ventana luminosa y aterrizar en la marca.',
    intendedRoute: ['parachute:shear-drop', 'parachute:landing-drift', 'goal'], seed: 3801,
  },
  {
    ...base, id: 'w18-l02', name: 'Órbitas rotas', stage: 'mastery', unlocksForm: null, allowedForms: ['normal', 'parachute', 'glider', 'balloon'],
    spawn: { x: 1, y: 8 }, worldWidth: 45, goal: { x: 43, y: 2.4, width: 1.2, height: 4.8 }, timeLimitMs: 124_000,
    rankThresholdsMs: { 'S+': 48_000, S: 65_000, A: 83_000, B: 101_000, C: 115_000 },
    gravityZones: [
      { id: 'inverted-orbit', x: 11, y: 6, width: 11, height: 12, gravityScale: -0.72, preferredForm: 'parachute' },
      { id: 'heavy-shear', x: 25, y: 5, width: 10, height: 10, gravityScale: 1.8, preferredForm: 'parachute' },
    ],
    currents: [
      { id: 'buoyant-pocket', x: 31, y: 5.5, width: 7, height: 10, forceX: 0.6, forceY: 12, preferredForm: 'balloon' },
      { id: 'orbit-crosswind', x: 39.5, y: 4.5, width: 8, height: 9, forceX: 3.6, forceY: 0.9, preferredForm: 'glider' },
    ],
    tutorial: 'La gravedad cambia de signo en los anillos partidos. Paracaídas regula la caída; Globo toma el ascenso y Planeador cruza el viento.',
    intendedRoute: ['parachute:inverted-orbit', 'parachute:heavy-shear', 'balloon:buoyant-pocket', 'glider:orbit-crosswind', 'goal'], seed: 3802,
  },
  {
    ...base, id: 'w18-l03', name: 'Gravedad fracturada', stage: 'finale', unlocksForm: null, allowedForms: ['normal', 'parachute', 'rope', 'stone', 'glider', 'spring'],
    spawn: { x: 1, y: 10 }, worldWidth: 64, goal: { x: 62, y: 2.3, width: 1.2, height: 4.6 }, timeLimitMs: 142_000,
    rankThresholdsMs: { 'S+': 61_000, S: 80_000, A: 100_000, B: 120_000, C: 133_000 },
    gravityZones: [
      { id: 'rapid-fall', x: 10, y: 7, width: 12, height: 14, gravityScale: 1.85, preferredForm: 'parachute' },
      { id: 'reverse-fracture', x: 31, y: 6.5, width: 10, height: 13, gravityScale: -0.88, preferredForm: 'parachute' },
      { id: 'soft-descent', x: 48, y: 4.5, width: 9, height: 9, gravityScale: 0.45, preferredForm: 'parachute' },
    ],
    ropeAnchors: [{ id: 'fracture-anchor', x: 24, y: 4.1, width: 0.9, height: 0.9, reach: 8 }],
    hazards: [{ id: 'impact-stone', x: 38, y: 0.42, width: 1.5, height: 0.84, kind: 'impact', damage: 14, intervalMs: 900 }],
    currents: [{ id: 'high-rift', x: 45, y: 5.5, width: 7, height: 10, forceX: 0.7, forceY: 14, preferredForm: 'glider' }],
    platforms: [{ id: 'spring-ledge', x: 56, y: 1.15, width: 3.2, height: 0.55, material: 'living' }],
    tutorial: 'Frena la caída, tira de la cuerda al borde invertido, endurece el aterrizaje con Piedra y rebota hacia la corriente final.',
    intendedRoute: ['parachute:rapid-fall', 'rope:fracture-anchor', 'parachute:reverse-fracture', 'stone:impact-stone', 'parachute:soft-descent', 'glider:high-rift', 'spring:spring-ledge', 'goal'], seed: 3803,
  },
];
