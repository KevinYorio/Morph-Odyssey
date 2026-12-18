import type { LevelDefinition } from './types';

const base = {
  schemaVersion: 1 as const,
  worldId: 'w13',
  worldName: 'Cinturón de Polaridad',
  biome: 'magnetic-zone' as const,
  stage: 'learn' as const,
  spawn: { x: 1, y: 0.4 },
  damageEnabled: true,
  gaps: [],
  platforms: [],
  movingPlatforms: [],
  timedGates: [],
  hazards: [],
};

export const WORLD_13_LEVELS: LevelDefinition[] = [
  {
    ...base, id: 'w13-l01', name: 'Polos opuestos', stage: 'learn', unlocksForm: 'magnet', allowedForms: ['normal', 'magnet'],
    worldWidth: 27, goal: { x: 25, y: 1.1, width: 1, height: 2.2 }, timeLimitMs: 72_000,
    rankThresholdsMs: { 'S+': 24_000, S: 36_000, A: 48_000, B: 60_000, C: 67_000 },
    magneticObjects: [
      { id: 'rear-anchor', x: 0, y: 0.65, width: 1.2, height: 1.3, polarity: 1, range: 3, strength: 4 },
      { id: 'north-relay', x: 7, y: 0.8, width: 1.5, height: 1.6, polarity: 1, range: 4.5, strength: 4 },
      { id: 'south-relay', x: 15, y: 0.8, width: 1.4, height: 1.8, polarity: -1, range: 4.5, strength: 4 },
    ],
    tutorial: 'Imán repele metales con el mismo signo y atrae los opuestos. Mantén Acción para alternar + y -; un metal detrás puede impulsarte hacia delante.',
    intendedRoute: ['magnet:+rear-anchor:repel', 'magnet:-north-relay:attract', 'magnet:+south-relay:attract', 'goal'], seed: 3301,
  },
  {
    ...base, id: 'w13-l02', name: 'Rieles suspendidos', stage: 'mastery', unlocksForm: null, allowedForms: ['normal', 'magnet', 'ball', 'sheet'],
    worldWidth: 37, goal: { x: 35, y: 2.2, width: 1.2, height: 5 }, timeLimitMs: 94_000,
    rankThresholdsMs: { 'S+': 39_000, S: 53_000, A: 67_000, B: 80_000, C: 88_000 },
    magneticObjects: [
      { id: 'suspended-rail-a', x: 5.5, y: 1.6, width: 1.5, height: 1.2, polarity: 1, range: 4.8, strength: 4 },
      { id: 'suspended-rail-b', x: 12.5, y: 1.8, width: 1.5, height: 1.2, polarity: -1, range: 4.8, strength: 4 },
      { id: 'suspended-rail-c', x: 19.3, y: 1.6, width: 1.5, height: 1.2, polarity: 1, range: 4.8, strength: 4 },
    ],
    platforms: [{ id: 'insulated-slit', x: 25, y: 1.18, width: 3.8, height: 0.42, material: 'living', passage: 'flat-slot' }],
    ramps: [{ id: 'magnetic-runout', x: 32, y: 0.8, width: 6, height: 1.6, direction: 'up-right', material: 'moss' }],
    tutorial: 'Los rieles de metal atraen o repelen según el signo activo. Lámina cruza la ranura aislante y Bola conserva la velocidad al salir.',
    intendedRoute: ['magnet:suspended-rail-a', 'magnet:suspended-rail-b', 'magnet:suspended-rail-c', 'sheet:insulated-slit', 'ball:magnetic-runout', 'goal'], seed: 3302,
  },
  {
    ...base, id: 'w13-l03', name: 'Pulso magnético', stage: 'finale', unlocksForm: null, allowedForms: ['normal', 'magnet', 'grip', 'spring', 'ball'],
    worldWidth: 42, goal: { x: 40, y: 2.4, width: 1.2, height: 6 }, timeLimitMs: 108_000,
    rankThresholdsMs: { 'S+': 43_000, S: 59_000, A: 74_000, B: 88_000, C: 99_000 },
    magneticObjects: [
      { id: 'timed-north-pulse', x: 5.5, y: 1.7, width: 1.4, height: 1.4, polarity: 1, range: 4.8, strength: 4, periodSeconds: 3.2, activeSeconds: 1.8, phase: 0.2 },
      { id: 'timed-south-pulse', x: 12.5, y: 1.8, width: 1.4, height: 1.4, polarity: -1, range: 4.8, strength: 4, periodSeconds: 3.6, activeSeconds: 2, phase: 1.2 },
      { id: 'return-pole', x: 29, y: 0.9, width: 1.4, height: 1.4, polarity: 1, range: 4.8, strength: 4 },
    ],
    platforms: [
      { id: 'magnetic-spire', x: 19, y: 3, width: 0.9, height: 6, material: 'living', grippable: true },
      { id: 'spring-coil', x: 25, y: 0.48, width: 1.2, height: 0.96, material: 'root' },
    ],
    ramps: [{ id: 'last-rail-ramp', x: 34, y: 0.8, width: 6, height: 1.6, direction: 'up-right', material: 'moss' }],
    tutorial: 'Los pulsos magnéticos se encienden y apagan con un ritmo visible. Repele el riel activo, sube por la marca de Garra y termina con Resorte y Bola.',
    intendedRoute: ['time:timed-north-pulse', 'polarity:timed-south-pulse', 'grip:magnetic-spire', 'spring:spring-coil', 'magnet:return-pole', 'ball:last-rail-ramp', 'goal'], seed: 3303,
  },
];
