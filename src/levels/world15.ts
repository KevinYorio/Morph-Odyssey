import type { LevelDefinition } from './types';

const base = {
  schemaVersion: 1 as const,
  worldId: 'w15',
  worldName: 'Cámara de Colosos',
  biome: 'organic-interior' as const,
  stage: 'learn' as const,
  spawn: { x: 1, y: 0.4 },
  damageEnabled: true,
  gaps: [],
  platforms: [],
  movingPlatforms: [],
  timedGates: [],
  hazards: [],
};

export const WORLD_15_LEVELS: LevelDefinition[] = [
  {
    ...base, id: 'w15-l01', name: 'Cámara gigantesca', stage: 'learn', unlocksForm: 'giant', allowedForms: ['normal', 'giant'],
    worldWidth: 30, goal: { x: 28, y: 1, width: 1.2, height: 2 }, timeLimitMs: 25_500,
    rankThresholdsMs: { 'S+': 10_500, S: 13_500, A: 16_500, B: 19_500, C: 22_500 },
    giantPressurePlates: [{ id: 'root-pressure-plate', x: 4.2, y: 0.32, width: 1.4, height: 0.28, gateIds: ['heart-door'] }],
    giantGates: [{ id: 'heart-door', x: 8.2, y: 1.7, width: 0.6, height: 3.4, plateId: 'root-pressure-plate' }],
    pushableBlocks: [{ id: 'cell-stone', x: 13.6, y: 0.72, width: 1.4, height: 1.44, minX: 13.6, maxX: 16.2, dockAtMax: true }],
    tutorial: 'Gigante ocupa más espacio, avanza despacio y puede empujar el bloque celular y hundir la placa grande. Su tamaño no cabe en conductos estrechos.',
    intendedRoute: ['giant:root-pressure-plate', 'giant:heart-door', 'push:cell-stone', 'goal'], seed: 3501,
  },
  {
    ...base, id: 'w15-l02', name: 'Conducto vivo', stage: 'mastery', unlocksForm: null, allowedForms: ['normal', 'giant', 'mini', 'liquid'],
    worldWidth: 39, goal: { x: 37, y: 1, width: 1.2, height: 2 }, timeLimitMs: 25_000,
    rankThresholdsMs: { 'S+': 12_000, S: 14_500, A: 17_500, B: 20_000, C: 22_500 },
    giantPressurePlates: [{ id: 'contraction-plate', x: 10, y: 0.32, width: 1.4, height: 0.28, gateIds: ['contraction-valve'] }],
    giantGates: [{ id: 'contraction-valve', x: 14, y: 1.7, width: 0.6, height: 3.4, plateId: 'contraction-plate' }],
    platforms: [
      { id: 'small-membrane', x: 20, y: 1.25, width: 3.2, height: 1.5, material: 'living', passage: 'mini-slot' },
      { id: 'fluid-capillary', x: 28, y: 1.35, width: 3.4, height: 1.2, material: 'moss', passage: 'liquid-tube' },
    ],
    tutorial: 'Gigante bloquea el mecanismo al pulsar su placa grande. Miniatura atraviesa la membrana contraída; Líquido fluye por el capilar.',
    intendedRoute: ['giant:contraction-plate', 'giant:contraction-valve', 'mini:small-membrane', 'liquid:fluid-capillary', 'goal'], seed: 3502,
  },
  {
    ...base, id: 'w15-l03', name: 'Pulso interior', stage: 'finale', unlocksForm: null, allowedForms: ['normal', 'giant', 'stone', 'sheet', 'rubber'],
    worldWidth: 44, goal: { x: 42, y: 1.2, width: 1.2, height: 2.4 }, timeLimitMs: 31_000,
    rankThresholdsMs: { 'S+': 16_500, S: 19_500, A: 22_500, B: 25_500, C: 28_000 },
    pushableBlocks: [{ id: 'core-lump', x: 6.2, y: 0.7, width: 1.4, height: 1.4, minX: 6.2, maxX: 10, dockAtMax: true }],
    giantPressurePlates: [{ id: 'pulse-plate', x: 12.5, y: 0.32, width: 1.5, height: 0.3, gateIds: ['muscle-valve'] }],
    giantGates: [{ id: 'muscle-valve', x: 16, y: 1.6, width: 0.6, height: 3.2, plateId: 'pulse-plate' }],
    timedGates: [{ id: 'contracting-ridge', x: 20, y: 1.35, width: 0.56, height: 2.7, periodSeconds: 5.2, openSeconds: 3.1, phase: 0.4 }],
    crackedFloors: [{ id: 'brittle-membrane', x: 26, y: 0.32, width: 3.2, height: 0.28, requiredForm: 'stone' }],
    platforms: [
      { id: 'flat-membrane', x: 31, y: 1.3, width: 3.4, height: 1.4, material: 'living', passage: 'flat-slot' },
      { id: 'elastic-fiber', x: 37.8, y: 0.18, width: 1.4, height: 0.36, material: 'root', elastic: true, rubberLaunch: true },
    ],
    tutorial: 'Empuja la masa y pulsa la placa. El pliegue orgánico se contrae con ritmo fijo; Piedra rompe la membrana, Lámina cruza el pliegue y Goma rebota en la fibra.',
    intendedRoute: ['giant:core-lump', 'giant:pulse-plate', 'giant:muscle-valve', 'time:contracting-ridge', 'stone:brittle-membrane', 'sheet:flat-membrane', 'rubber:elastic-fiber', 'goal'], seed: 3503,
  },
];
