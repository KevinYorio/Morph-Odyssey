import type { LevelDefinition } from './types';

const base = {
  schemaVersion: 1 as const,
  worldId: 'w17',
  worldName: 'Fosa de Anclajes',
  biome: 'abyssal-cavern' as const,
  stage: 'learn' as const,
  spawn: { x: 1, y: 0.4 },
  damageEnabled: true,
  gaps: [],
  platforms: [],
  movingPlatforms: [],
  timedGates: [],
  hazards: [],
};

export const WORLD_17_LEVELS: LevelDefinition[] = [
  {
    ...base, id: 'w17-l01', name: 'Anclajes abisales', stage: 'learn', unlocksForm: 'rope', allowedForms: ['normal', 'rope'],
    worldWidth: 36, goal: { x: 34, y: 1.2, width: 1.2, height: 2.4 }, timeLimitMs: 102_000,
    rankThresholdsMs: { 'S+': 34_000, S: 48_000, A: 65_000, B: 82_000, C: 94_000 },
    ropeAnchors: [
      { id: 'stalactite-hook', x: 5.6, y: 3.6, width: 0.85, height: 0.85, reach: 8 },
      { id: 'shelf-hook', x: 16.2, y: 4.4, width: 0.9, height: 0.9, reach: 8 },
      { id: 'exit-hook', x: 27.2, y: 3.8, width: 0.85, height: 0.85, reach: 8 },
    ],
    tutorial: 'Cuerda busca el anclaje visible más cercano dentro de su alcance. Mantén Acción para balancearte; soltarla libera la cuerda.',
    intendedRoute: ['rope:stalactite-hook', 'rope:shelf-hook', 'rope:exit-hook', 'goal'], seed: 3701,
  },
  {
    ...base, id: 'w17-l02', name: 'Puentes sumergidos', stage: 'mastery', unlocksForm: null, allowedForms: ['normal', 'rope', 'liquid', 'ice', 'mini'],
    worldWidth: 51, goal: { x: 49, y: 1.1, width: 1.2, height: 2.2 }, timeLimitMs: 122_000,
    rankThresholdsMs: { 'S+': 49_000, S: 65_000, A: 82_000, B: 100_000, C: 114_000 },
    ropeAnchors: [
      { id: 'upper-anchor', x: 5.4, y: 3.8, width: 0.9, height: 0.9, reach: 8 },
      { id: 'mid-anchor', x: 15.4, y: 3.8, width: 0.9, height: 0.9, reach: 8 },
      { id: 'far-anchor', x: 40.5, y: 3.8, width: 0.9, height: 0.9, reach: 8 },
    ],
    platforms: [
      { id: 'liquid-conduit', x: 20.5, y: 1.12, width: 2.1, height: 1.08, material: 'living', passage: 'liquid-tube' },
      { id: 'small-drain', x: 33, y: 1.18, width: 2.4, height: 1.08, material: 'living', passage: 'mini-slot' },
    ],
    wetSurfaces: [{ id: 'flooded-shelf', x: 25.5, y: 0.35, width: 4.6, height: 0.28, freezeAsSensor: true }],
    hazards: [{ id: 'flooded-shelf-water', x: 25.5, y: 0.28, width: 4.6, height: 0.48, kind: 'water', damage: 8, intervalMs: 800 }],
    tutorial: 'Sigue los anclajes sobre el agua. Hielo fija el tramo inundado; Líquido atraviesa el drenaje y Miniatura cabe en la salida estrecha.',
    intendedRoute: ['rope:upper-anchor', 'rope:mid-anchor', 'liquid:liquid-conduit', 'ice:flooded-shelf', 'mini:small-drain', 'rope:far-anchor', 'goal'], seed: 3702,
  },
  {
    ...base, id: 'w17-l03', name: 'Fosa ascendente', stage: 'finale', unlocksForm: null, allowedForms: ['normal', 'rope', 'grip', 'balloon', 'glider'],
    worldWidth: 59, goal: { x: 57, y: 8.5, width: 1.2, height: 13 }, timeLimitMs: 138_000,
    rankThresholdsMs: { 'S+': 58_000, S: 76_000, A: 96_000, B: 116_000, C: 129_000 },
    ropeAnchors: [
      { id: 'lower-hook', x: 6, y: 3.5, width: 0.9, height: 0.9, reach: 8 },
      { id: 'middle-hook', x: 17, y: 3.8, width: 0.9, height: 0.9, reach: 8 },
      { id: 'upper-hook', x: 29, y: 3.8, width: 0.9, height: 0.9, reach: 8 },
    ],
    platforms: [{ id: 'climb-spine', x: 35, y: 3.6, width: 0.85, height: 7.2, material: 'living', grippable: true }],
    currents: [
      { id: 'shaft-thermal', x: 43, y: 4.8, width: 8, height: 9.5, forceX: 0.6, forceY: 19, preferredForm: 'balloon' },
      { id: 'crossdraft', x: 52, y: 9.4, width: 11, height: 9, forceX: 3.2, forceY: 1.4, preferredForm: 'glider' },
    ],
    tutorial: 'Balancea entre anclajes, trepa por la espina marcada, gana altura con Globo y planea hacia la salida sin corriente vertical.',
    intendedRoute: ['rope:lower-hook', 'rope:middle-hook', 'rope:upper-hook', 'grip:climb-spine', 'balloon:shaft-thermal', 'glider:crossdraft', 'goal'], seed: 3703,
  },
];
