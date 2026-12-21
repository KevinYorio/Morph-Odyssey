import { WORLD_01_LEVELS } from './world01';
import { WORLD_02_LEVELS } from './world02';
import { WORLD_03_LEVELS } from './world03';
import { WORLD_04_LEVELS } from './world04';
import { WORLD_05_LEVELS } from './world05';
import { WORLD_06_LEVELS } from './world06';
import { WORLD_07_LEVELS } from './world07';
import { WORLD_08_LEVELS } from './world08';
import { WORLD_09_LEVELS } from './world09';
import { WORLD_10_LEVELS } from './world10';
import { WORLD_11_LEVELS } from './world11';
import { WORLD_12_LEVELS } from './world12';
import { WORLD_13_LEVELS } from './world13';
import { WORLD_14_LEVELS } from './world14';
import { WORLD_15_LEVELS } from './world15';
import { WORLD_16_LEVELS } from './world16';
import { WORLD_17_LEVELS } from './world17';
import { WORLD_18_LEVELS } from './world18';
import { WORLD_19_LEVELS } from './world19';
import type { LevelDefinition } from './types';

export const CAMPAIGN_LEVELS: LevelDefinition[] = [...WORLD_01_LEVELS, ...WORLD_02_LEVELS, ...WORLD_03_LEVELS, ...WORLD_04_LEVELS, ...WORLD_05_LEVELS, ...WORLD_06_LEVELS, ...WORLD_07_LEVELS, ...WORLD_08_LEVELS, ...WORLD_09_LEVELS, ...WORLD_10_LEVELS, ...WORLD_11_LEVELS, ...WORLD_12_LEVELS, ...WORLD_13_LEVELS, ...WORLD_14_LEVELS, ...WORLD_15_LEVELS, ...WORLD_16_LEVELS, ...WORLD_17_LEVELS, ...WORLD_18_LEVELS, ...WORLD_19_LEVELS];

export function getLevel(id: string): LevelDefinition | undefined {
  return CAMPAIGN_LEVELS.find((level) => level.id === id);
}

export function validateLevels(levels: LevelDefinition[]): string[] {
  const errors: string[] = [];
  const ids = new Set<string>();
  for (const level of levels) {
    if (ids.has(level.id)) errors.push(`${level.id}: id duplicado`);
    ids.add(level.id);
    if (!level.id.match(/^w\d{2}-l\d{2}$/)) errors.push(`${level.id}: formato de id inválido`);
    if (!level.allowedForms.includes('normal')) errors.push(`${level.id}: falta la forma natural`);
    if (level.unlocksForm && !level.allowedForms.includes(level.unlocksForm)) errors.push(`${level.id}: desbloqueo ausente de allowedForms`);
    if (level.timeLimitMs <= 3_000) errors.push(`${level.id}: límite no deja tiempo tras la cuenta regresiva`);
    const thresholds = [level.rankThresholdsMs['S+'], level.rankThresholdsMs.S, level.rankThresholdsMs.A, level.rankThresholdsMs.B, level.rankThresholdsMs.C, level.timeLimitMs];
    if (thresholds.some((time, index) => index > 0 && (time <= (thresholds[index - 1] ?? 0) || time > level.timeLimitMs))) {
      errors.push(`${level.id}: umbrales de rango deben subir estrictamente y caber en el límite`);
    }
    if (level.goal.x + level.goal.width / 2 > level.worldWidth) errors.push(`${level.id}: meta fuera del mundo`);
    if (level.seed <= 0 || !Number.isFinite(level.seed)) errors.push(`${level.id}: semilla inválida`);
    if (Number(level.id.slice(1, 3)) < 4 && level.damageEnabled) errors.push(`${level.id}: daño no permitido en los primeros nueve niveles`);
    const objectIds = [...level.platforms, ...(level.ramps ?? []), ...(level.wetSurfaces ?? []), ...(level.iceBlocks ?? []), ...(level.thermalSensors ?? []), ...(level.thermalGates ?? []), ...(level.magneticObjects ?? []), ...(level.circuitNodes ?? []), ...(level.circuitGates ?? []), ...(level.pushableBlocks ?? []), ...(level.giantPressurePlates ?? []), ...(level.giantGates ?? []), ...(level.crackedFloors ?? []), ...(level.porousFilters ?? []), ...(level.ropeAnchors ?? []), ...(level.gravityZones ?? []), ...(level.splitMergeZones ?? []), ...(level.splitPressurePlates ?? []), ...(level.splitGates ?? []), ...level.movingPlatforms, ...level.timedGates, ...(level.hazards ?? []), ...(level.currents ?? [])].map((object) => object.id);
    if (new Set(objectIds).size !== objectIds.length) errors.push(`${level.id}: ids de objetos duplicados`);
    for (const object of [...level.platforms, ...(level.ramps ?? []), ...(level.wetSurfaces ?? []), ...(level.iceBlocks ?? []), ...(level.thermalSensors ?? []), ...(level.thermalGates ?? []), ...(level.magneticObjects ?? []), ...(level.circuitNodes ?? []), ...(level.circuitGates ?? []), ...(level.pushableBlocks ?? []), ...(level.giantPressurePlates ?? []), ...(level.giantGates ?? []), ...(level.crackedFloors ?? []), ...(level.porousFilters ?? []), ...(level.ropeAnchors ?? []), ...(level.gravityZones ?? []), ...(level.splitMergeZones ?? []), ...(level.splitPressurePlates ?? []), ...(level.splitGates ?? []), ...level.movingPlatforms, ...level.timedGates, ...(level.hazards ?? []), ...(level.currents ?? [])]) {
      if (![object.x, object.y, object.width, object.height].every(Number.isFinite) || object.width <= 0 || object.height <= 0) {
        errors.push(`${level.id}/${object.id}: geometría inválida`);
      }
    }
    for (const ramp of level.ramps ?? []) if (!['up-right', 'down-right'].includes(ramp.direction)) errors.push(`${level.id}/${ramp.id}: dirección de rampa inválida`);
    let previousGapEnd = -Infinity;
    for (const gap of [...level.gaps].sort((a, b) => a.startX - b.startX)) {
      if (!Number.isFinite(gap.startX) || !Number.isFinite(gap.endX) || gap.startX < previousGapEnd || gap.startX >= gap.endX || gap.endX > level.worldWidth) {
        errors.push(`${level.id}: zona de caída inválida`);
      }
      previousGapEnd = gap.endX;
    }
    for (const gap of level.gaps) {
      const movingBridge = level.movingPlatforms.some((platform) => platform.x + platform.width / 2 >= gap.startX && platform.x - platform.width / 2 <= gap.endX);
      const iceBridge = (level.wetSurfaces ?? []).some((surface) => surface.x - surface.width / 2 <= gap.startX && surface.x + surface.width / 2 >= gap.endX);
      const naturalJump = gap.endX - gap.startX <= 1.65 && level.allowedForms.includes('normal');
      const balloonFlight = level.allowedForms.includes('balloon');
      if (!movingBridge && !iceBridge && !naturalJump && !balloonFlight) errors.push(`${level.id}: every gap needs a bridge or a compatible jump/flight form`);
    }
    if ((level.wetSurfaces?.length ?? 0) > 0 && !level.allowedForms.includes('ice')) errors.push(`${level.id}: frozen wet surfaces require Ice in allowedForms`);
    if (((level.iceBlocks?.length ?? 0) > 0 || (level.thermalSensors?.length ?? 0) > 0) && !level.allowedForms.includes('fire')) errors.push(`${level.id}: ice blocks and thermal sensors require Fire in allowedForms`);
    if ((level.magneticObjects?.length ?? 0) > 0 && !level.allowedForms.includes('magnet')) errors.push(`${level.id}: magnetic objects require Magnet in allowedForms`);
    if (((level.circuitNodes?.length ?? 0) > 0 || (level.circuitGates?.length ?? 0) > 0) && !level.allowedForms.includes('spark')) errors.push(`${level.id}: circuit objects require Electricity in allowedForms`);
    if (((level.pushableBlocks?.length ?? 0) > 0 || (level.giantPressurePlates?.length ?? 0) > 0 || (level.giantGates?.length ?? 0) > 0) && !level.allowedForms.includes('giant')) errors.push(`${level.id}: giant mechanisms require Giant in allowedForms`);
    if ((level.crackedFloors?.length ?? 0) > 0 && level.crackedFloors!.some((floor) => !level.allowedForms.includes(floor.requiredForm))) errors.push(`${level.id}: cracked floors require their breaking form in allowedForms`);
    if ((level.porousFilters?.length ?? 0) > 0 && !level.allowedForms.includes('gas')) errors.push(`${level.id}: porous filters require Gas in allowedForms`);
    if ((level.ropeAnchors?.length ?? 0) > 0 && !level.allowedForms.includes('rope')) errors.push(`${level.id}: rope anchors require Rope in allowedForms`);
    if (level.splitCount !== undefined && (!Number.isInteger(level.splitCount) || level.splitCount < 2 || level.splitCount > 4)) errors.push(`${level.id}: Split must create between 2 and 4 bodies`);
    if (level.allowedForms.includes('split') && (level.splitCount === undefined || (level.splitMergeZones?.length ?? 0) === 0)) errors.push(`${level.id}: Split requires a body count and at least one merge zone`);
    if (((level.splitPressurePlates?.length ?? 0) > 0 || (level.splitGates?.length ?? 0) > 0) && !level.allowedForms.includes('split')) errors.push(`${level.id}: Split mechanisms require Split in allowedForms`);
    if ((level.splitPressurePlates?.length ?? 0) > (level.splitCount ?? 0)) errors.push(`${level.id}: Split needs at least one body for every simultaneous pressure plate`);
    for (const gate of level.splitGates ?? []) {
      if (gate.plateIds.length < 2) errors.push(`${level.id}/${gate.id}: Split gates require at least two simultaneous pressure plates`);
      for (const plateId of gate.plateIds) if (!(level.splitPressurePlates ?? []).some((plate) => plate.id === plateId)) errors.push(`${level.id}/${gate.id}: references missing Split pressure plate ${plateId}`);
    }
    for (const anchor of level.ropeAnchors ?? []) if (anchor.reach !== undefined && (!Number.isFinite(anchor.reach) || anchor.reach <= 0)) errors.push(`${level.id}/${anchor.id}: rope anchor reach must be positive`);
    for (const zone of level.gravityZones ?? []) {
      if (!Number.isFinite(zone.gravityScale) || Math.abs(zone.gravityScale) > 2.5) errors.push(`${level.id}/${zone.id}: gravity scale must be finite and between -2.5 and 2.5`);
      if (zone.preferredForm && !level.allowedForms.includes(zone.preferredForm)) errors.push(`${level.id}/${zone.id}: preferred gravity-zone form is not available`);
    }
    for (const platform of level.platforms) if (platform.rubberLaunch && (!platform.elastic || !level.allowedForms.includes('rubber'))) errors.push(`${level.id}/${platform.id}: rubber launchers require an elastic surface and Rubber in allowedForms`);
    for (const gate of level.thermalGates ?? []) if (!(level.thermalSensors ?? []).some((sensor) => sensor.id === gate.sensorId)) errors.push(`${level.id}/${gate.id}: thermal gate references a missing sensor`);
    for (const moving of level.movingPlatforms) if (moving.motion.periodSeconds <= 0 || moving.motion.distance <= 0) errors.push(`${level.id}/${moving.id}: movimiento inválido`);
    for (const gate of level.timedGates) if (gate.openSeconds <= 0 || gate.openSeconds >= gate.periodSeconds) errors.push(`${level.id}/${gate.id}: ventana de apertura inválida`);
    for (const hazard of level.hazards ?? []) {
      if (hazard.damage <= 0 || hazard.intervalMs < 500) errors.push(`${level.id}/${hazard.id}: invalid hazard damage or interval`);
    }
    for (const current of level.currents ?? []) {
      if (![current.forceX, current.forceY].every(Number.isFinite) || Math.hypot(current.forceX, current.forceY) < 0.1) {
        errors.push(`${level.id}/${current.id}: current must have a finite non-zero force`);
      }
      if (current.preferredForm && !level.allowedForms.includes(current.preferredForm)) errors.push(`${level.id}/${current.id}: preferred current form is not available`);
    }
    for (const object of level.magneticObjects ?? []) {
      if ((object.polarity !== 1 && object.polarity !== -1) || object.range <= 0 || object.strength <= 0) errors.push(`${level.id}/${object.id}: invalid magnetic polarity, range or strength`);
      if (object.periodSeconds !== undefined && (object.periodSeconds <= 0 || (object.activeSeconds ?? 0) <= 0 || (object.activeSeconds ?? 0) > object.periodSeconds)) errors.push(`${level.id}/${object.id}: invalid magnetic field cycle`);
    }
    if ((level.circuitNodes?.length ?? 0) > 0) {
      const nodes = new Map(level.circuitNodes!.map((node) => [node.id, node]));
      const terminals = level.circuitNodes!.filter((node) => node.terminal);
      if (terminals.length === 0) errors.push(`${level.id}: circuit graph needs an entry terminal`);
      if (!level.circuitNodes!.some((node) => node.exit)) errors.push(`${level.id}: circuit graph needs an exit terminal`);
      for (const node of level.circuitNodes!) {
        if (node.links.includes(node.id)) errors.push(`${level.id}/${node.id}: circuit node cannot link to itself`);
        for (const link of node.links) if (!nodes.has(link)) errors.push(`${level.id}/${node.id}: circuit link references missing node ${link}`);
      }
      const reachable = new Set<string>();
      const pending = terminals.map((node) => node.id);
      while (pending.length > 0) {
        const id = pending.pop();
        if (!id || reachable.has(id)) continue;
        reachable.add(id);
        pending.push(...(nodes.get(id)?.links ?? []));
      }
      for (const node of level.circuitNodes!) if (!reachable.has(node.id)) errors.push(`${level.id}/${node.id}: circuit node is unreachable from every entry terminal`);
    }
    for (const gate of level.circuitGates ?? []) if (!(level.circuitNodes ?? []).some((node) => node.id === gate.nodeId)) errors.push(`${level.id}/${gate.id}: circuit gate references a missing node`);
    for (const block of level.pushableBlocks ?? []) if (block.minX > block.x || block.x > block.maxX) errors.push(`${level.id}/${block.id}: pushable block starts outside its movement range`);
    for (const plate of level.giantPressurePlates ?? []) for (const gateId of plate.gateIds) if (!(level.giantGates ?? []).some((gate) => gate.id === gateId && gate.plateId === plate.id)) errors.push(`${level.id}/${plate.id}: pressure plate references a missing giant gate ${gateId}`);
    for (const gate of level.giantGates ?? []) if (!(level.giantPressurePlates ?? []).some((plate) => plate.id === gate.plateId && plate.gateIds.includes(gate.id))) errors.push(`${level.id}/${gate.id}: giant gate references a missing pressure plate`);
  }
  return errors;
}

