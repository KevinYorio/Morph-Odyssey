import type { LevelDefinition, Rect } from '../../src/levels/types';
import { createSession } from '../../src/simulation/session';
import type { GameMode, SessionSnapshot } from '../../src/simulation/session';
import { FIXED_DT, PLAYER_RADIUS } from '../../src/simulation/levelSimulation';

export interface RouteFixtureResult {
  id: string;
  phase: SessionSnapshot['phase'];
  elapsedMs: number;
  rank: SessionSnapshot['rank'];
  requiredFormsUsed: string[];
  obstaclesPassed: string[];
  circuitNodesReached: string[];
  giantGatesOpen: Record<string, boolean>;
  splitPressurePlates: Record<string, boolean>;
  splitGatesOpen: Record<string, boolean>;
  crackedFloorsBroken: Record<string, boolean>;
  porousFiltersPassed: Record<string, boolean>;
  ropeAnchorId: string | null;
  ropeAnchorsUsed: string[];
  pushableBlockPositions: Array<{ id: string; x: number; y: number; docked: boolean }>;
  gatesOpened: string[];
  movingPlatformTravel: number[];
  movingPlatformLanded: boolean;
  gapCrossed: boolean;
  debug: string[];
  finalX: number;
  finalY: number;
  finalForm: string;
  finalSplitBodies: Array<{ x: number; y: number; focused: boolean }>;
}

export async function runGuidedRoute(level: LevelDefinition, mode: GameMode = 'campaign'): Promise<RouteFixtureResult> {
  const session = await createSession(level, mode);
  const requiredFormsUsed: string[] = [];
  const obstacles = [
    ...level.platforms.map((platform) => ({ ...platform, routeType: 'platform' as const })),
    ...(level.ramps ?? []).map((ramp) => ({ ...ramp, routeType: 'ramp' as const })),
    ...(level.wetSurfaces ?? []).map((surface) => ({ ...surface, routeType: 'ice' as const })),
    ...(level.iceBlocks ?? []).map((block) => ({ ...block, routeType: 'ice-block' as const })),
    ...(level.thermalSensors ?? []).map((sensor) => ({ ...sensor, routeType: 'thermal-sensor' as const })),
    ...(level.thermalGates ?? []).map((gate) => ({ ...gate, routeType: 'thermal-gate' as const })),
    ...(level.magneticObjects ?? []).map((object) => ({ ...object, routeType: 'magnet' as const })),
    ...(level.circuitNodes ?? []).map((node) => ({ ...node, routeType: 'circuit' as const })),
    ...(level.circuitGates ?? []).map((gate) => ({ ...gate, routeType: 'circuit-gate' as const })),
    ...(level.pushableBlocks ?? []).map((block) => ({ ...block, routeType: 'giant-block' as const })),
    ...(level.giantPressurePlates ?? []).map((plate) => ({ ...plate, routeType: 'giant-plate' as const })),
    ...(level.giantGates ?? []).map((gate) => ({ ...gate, routeType: 'giant-gate' as const })),
    ...(level.crackedFloors ?? []).map((floor) => ({ ...floor, routeType: 'cracked-floor' as const })),
    ...(level.porousFilters ?? []).map((filter) => ({ ...filter, routeType: 'porous-filter' as const })),
    ...(level.ropeAnchors ?? []).map((anchor) => ({ ...anchor, routeType: 'rope-anchor' as const })),
    ...(level.gravityZones ?? []).map((zone) => ({ ...zone, routeType: 'gravity-zone' as const })),
    ...(level.splitPressurePlates ?? []).map((plate) => ({ ...plate, routeType: 'split-plate' as const })),
    ...(level.splitGates ?? []).map((gate) => ({ ...gate, routeType: 'split-gate' as const })),
    ...level.timedGates.map((gate) => ({ ...gate, routeType: 'gate' as const })),
    ...(level.hazards ?? []).map((hazard) => ({ ...hazard, routeType: 'hazard' as const })),
    ...(level.currents ?? []).map((current) => ({ ...current, routeType: 'current' as const })),
  ].sort((a, b) => a.x - a.width / 2 - (b.x - b.width / 2));
  const obstaclesPassed = new Set<string>();
  const gatesOpened = new Set<string>();
  const movingPositions = new Map<string, number[]>();
  const gap = level.gaps[0];
  const movingDef = level.movingPlatforms[0];
  let simpleGapIndex = 0;
  let gapStage: 'approach' | 'charge-lift' | 'air-lift' | 'ride' | 'charge-exit' | 'air-exit' | 'complete' = gap && movingDef ? 'approach' : 'complete';
  let movingPlatformLanded = false;
  const debug: string[] = [];
  let charging = false;
  let inFlight = false;
  let lastSnapshot = session.snapshot();
  const maxSteps = Math.floor(level.timeLimitMs / (FIXED_DT * 1000)) + 8;

  try {
    for (let i = 0; i < Math.round(3 / FIXED_DT); i += 1) {
      lastSnapshot = session.step({ moveX: 0, springHeld: false, springReleased: false });
    }
    for (let i = 0; i < maxSteps && session.phase === 'running'; i += 1) {
      let state = session.simulation.snapshot();
      if (session.transformations.current !== 'normal' && !requiredFormsUsed.includes(session.transformations.current)) {
        requiredFormsUsed.push(session.transformations.current);
      }
      for (const plate of level.splitPressurePlates ?? []) {
        if (state.splitPressurePlates[plate.id]) obstaclesPassed.add(plate.id);
      }
      if (session.transformations.current === 'ball' && i % 60 === 0 && debug.length < 64) {
        debug.push(`ball@${i}:${state.x.toFixed(2)},${state.y.toFixed(2)},v${state.vx.toFixed(2)},${state.vy.toFixed(2)},g${Number(state.grounded)}`);
      }
      if (session.transformations.current === 'balloon' && i % 120 === 0 && debug.length < 24) {
        debug.push(`balloon@${i}:${state.x.toFixed(2)},${state.y.toFixed(2)},v${state.vx.toFixed(2)},${state.vy.toFixed(2)}`);
      }
      if (session.transformations.current === 'ice' && i % 120 === 0 && debug.length < 24) {
        debug.push(`ice@${i}:${state.x.toFixed(2)},${state.y.toFixed(2)},v${state.vx.toFixed(2)},${state.vy.toFixed(2)},g${Number(state.grounded)}f${Number(Object.values(state.frozenSurfaces).some(Boolean))}`);
      }
      if (session.transformations.current === 'giant' && i % 120 === 0 && debug.length < 32) {
        debug.push(`giant@${i}:${state.x.toFixed(2)},${state.y.toFixed(2)},v${state.vx.toFixed(2)},${state.vy.toFixed(2)},g${Number(state.grounded)}`);
      }
      let target = obstacles.find((obstacle) => !obstaclesPassed.has(obstacle.id));
      if (target?.routeType === 'ice') {
        const gripDetour = obstacles.find((obstacle) => obstacle.routeType === 'platform' && obstacle.grippable === true
          && !obstaclesPassed.has(obstacle.id) && obstacle.x > state.x
          && obstacle.x - state.x <= obstacle.width / 2 + 0.9);
        if (gripDetour) target = gripDetour;
      }
      if (target?.routeType === 'split-plate' && state.splitPressurePlates[target.id]) {
        obstaclesPassed.add(target.id);
        target = obstacles.find((obstacle) => !obstaclesPassed.has(obstacle.id));
      }
      if (target?.routeType === 'split-gate' && state.splitGatesOpen[target.id]) {
        obstaclesPassed.add(target.id);
        target = obstacles.find((obstacle) => !obstaclesPassed.has(obstacle.id));
      }
      if (target?.routeType === 'giant-block' && state.pushableBlockPositions.find((position) => position.id === target!.id)?.docked) {
        obstaclesPassed.add(target.id);
        target = obstacles.find((obstacle) => !obstaclesPassed.has(obstacle.id));
      }
      if (target?.routeType === 'rope-anchor' && state.ropeAnchorsUsed.includes(target.id)
        && state.x > target.x + target.width / 2 + PLAYER_RADIUS + 0.08) {
        obstaclesPassed.add(target.id);
        target = obstacles.find((obstacle) => !obstaclesPassed.has(obstacle.id));
      }
      const targetForm = !target ? session.transformations.current === 'split' && Object.values(state.splitGatesOpen).some(Boolean) ? 'normal' : session.transformations.current
        : target.routeType === 'platform' && target.passage === 'low-ceiling' ? 'mini'
          : target.routeType === 'platform' && target.passage === 'natural-jump' ? 'normal'
          : target.routeType === 'platform' && target.passage === 'flat-slot' ? 'sheet'
            : target.routeType === 'platform' && target.passage === 'mini-slot' ? 'mini'
              : target.routeType === 'platform' && target.passage === 'liquid-tube' ? 'liquid'
          : target.routeType === 'ramp' ? 'ball'
            : target.routeType === 'ice' ? 'ice'
              : target.routeType === 'ice-block' || target.routeType === 'thermal-sensor' || target.routeType === 'thermal-gate' ? 'fire'
                      : target.routeType === 'platform' && target.elastic && level.allowedForms.includes('rubber') ? 'rubber'
                : target.routeType === 'platform' && target.grippable && level.allowedForms.includes('grip') ? 'grip'
                  : target.routeType === 'platform' && target.grippable && level.allowedForms.includes('rubber') ? 'rubber'
                  : target.routeType === 'magnet' ? 'magnet'
                    : target.routeType === 'circuit' || target.routeType === 'circuit-gate' ? 'spark'
                      : target.routeType === 'giant-block' || target.routeType === 'giant-plate' || target.routeType === 'giant-gate' ? 'giant'
                        : target.routeType === 'cracked-floor' ? target.requiredForm
                      : target.routeType === 'porous-filter' ? 'gas'
                          : target.routeType === 'split-plate' || target.routeType === 'split-gate' ? 'split'
                          : target.routeType === 'rope-anchor' ? 'rope'
                            : target.routeType === 'gravity-zone' ? target.preferredForm ?? 'parachute'
                  : target.routeType === 'hazard' && target.kind === 'water' && level.allowedForms.includes('liquid') ? 'liquid'
                  : target.routeType === 'hazard' && (target.kind === 'water' || target.kind === 'heat') && level.allowedForms.includes('fire') ? 'fire'
                  : target.routeType === 'current' && target.preferredForm ? target.preferredForm
                    : target.routeType === 'current' && level.allowedForms.includes('balloon') ? 'balloon'
                    : target.routeType === 'hazard' && target.kind === 'impact' && level.allowedForms.includes('stone') ? 'stone'
                      : level.allowedForms.includes('spring') ? 'spring' : level.allowedForms.find((form) => form !== 'normal') ?? 'normal';
      const rubberLauncherTarget = target?.routeType === 'platform' && target.rubberLaunch === true;
      if (target?.routeType === 'magnet' && session.transformations.current === 'magnet') {
        const targetPolarity = target.x < state.x ? target.polarity : target.polarity === 1 ? -1 : 1;
        if (state.magneticPolarity !== targetPolarity) {
          lastSnapshot = session.step({ moveX: 0, springHeld: false, springReleased: false, magnetActionHeld: true });
          lastSnapshot = session.step({ moveX: 0, springHeld: false, springReleased: false, magnetActionHeld: false });
          continue;
        }
      }
      if (targetForm !== session.transformations.current) {
        const forms = session.transformations.allowedForms;
        const currentIndex = forms.indexOf(session.transformations.current);
        const targetIndex = forms.indexOf(targetForm);
        const nextDistance = (targetIndex - currentIndex + forms.length) % forms.length;
        const previousDistance = (currentIndex - targetIndex + forms.length) % forms.length;
        const action = targetForm === 'normal' ? 'normal' : nextDistance <= previousDistance ? 'next' : 'previous';
        lastSnapshot = session.step({ moveX: 0, springHeld: false, springReleased: false, transform: action });
        if (level.id === 'w10-l03' && debug.length < 32) debug.push(`request@${state.x.toFixed(2)}:${session.transformations.current}->${targetForm}:${lastSnapshot.transformResult}`);
        if (lastSnapshot.transformResult === 'rejected-space' && debug.length < 64) debug.push(`form-space@${state.x.toFixed(2)},${state.y.toFixed(2)}:${targetForm}`);
        if (lastSnapshot.transformResult === 'started') {
          for (let transition = 0; transition < 23; transition += 1) {
            lastSnapshot = session.step({ moveX: 0, springHeld: false, springReleased: false });
          }
        }
        continue;
      }

      if (target?.routeType === 'split-plate' && session.transformations.current === 'split') {
        const plateIndex = (level.splitPressurePlates ?? []).findIndex((plate) => plate.id === target!.id);
        const wantedFocus = Math.max(0, plateIndex) % Math.max(1, level.splitCount ?? 2);
        const focusedIndex = state.splitBodies.findIndex((body) => body.focused);
        if (focusedIndex !== wantedFocus) {
          const count = Math.max(1, state.splitBodies.length);
          const nextDistance = (wantedFocus - focusedIndex + count) % count;
          const previousDistance = (focusedIndex - wantedFocus + count) % count;
          lastSnapshot = session.step({ moveX: 0, moveY: nextDistance <= previousDistance ? 1 : -1, springHeld: false, springReleased: false });
          lastSnapshot = session.step({ moveX: 0, moveY: 0, springHeld: false, springReleased: false });
          continue;
        }
        const towardPlate = Math.abs(target.x - state.x) > 0.3 ? Math.sign(target.x - state.x) : 0;
        lastSnapshot = session.step({ moveX: towardPlate, springHeld: false, springReleased: false });
        continue;
      }
      if (session.transformations.current !== 'normal' && !requiredFormsUsed.includes(session.transformations.current)) {
        requiredFormsUsed.push(session.transformations.current);
      }

      for (const [id, open] of Object.entries(state.gateOpen)) if (open) gatesOpened.add(id);
      for (const [id, open] of Object.entries(state.thermalGatesOpen)) if (open) gatesOpened.add(id);
      for (const moving of state.movingPlatformPositions) {
        const history = movingPositions.get(moving.id) ?? [];
        history.push(moving.x + moving.y);
        movingPositions.set(moving.id, history);
      }

      let handlingGap = false;
      let gapMove = 1;
      let gapHeld = false;
      let gapReleased = false;
      if (gap && movingDef && gapStage !== 'complete') {
        const preGap = obstacles.filter((obstacle) => obstacle.x - obstacle.width / 2 < gap.startX);
        const allPreGapObstaclesPassed = preGap.every((obstacle) => obstaclesPassed.has(obstacle.id));
        const takeoffX = gap.startX - 2.0;
        if (allPreGapObstaclesPassed && state.x >= takeoffX) {
          handlingGap = true;
          const lift = state.movingPlatformPositions.find((platform) => platform.id === movingDef.id);
          if (state.safeReturn) {
            debug.push(`return@${i}:${state.x.toFixed(2)},${state.y.toFixed(2)}`);
            gapStage = 'approach'; charging = false; inFlight = false;
          }
          if (gapStage === 'approach') {
            if (debug.length < 32 && i % 24 === 0) debug.push(`approach@${i}:${state.x.toFixed(2)},${state.y.toFixed(2)},g${Number(state.grounded)} lift${lift?.x.toFixed(2)}`);
            gapMove = 0;
            if (state.grounded && lift && lift.x - movingDef.width / 2 - state.x <= 6.0
              && lift.x + movingDef.width / 2 > state.x + 0.35) {
              gapStage = 'charge-lift';
              charging = true;
              debug.push(`chargeLift@${i}:${state.x.toFixed(2)},${state.y.toFixed(2)},lift${lift.x.toFixed(2)}`);
            }
          } else if (gapStage === 'charge-lift') {
            gapMove = 0;
            gapHeld = state.springCharge < 0.84;
            if (!gapHeld && state.springCharge >= 0.84) {
              gapReleased = true;
              gapStage = 'air-lift';
              debug.push(`releaseLift@${i}:${state.x.toFixed(2)},${state.y.toFixed(2)},lift${lift?.x.toFixed(2)}`);
            }
          } else if (gapStage === 'air-lift') {
            if (debug.length < 60 && i % 12 === 0) debug.push(`air@${i}:${state.x.toFixed(2)},${state.y.toFixed(2)},g${Number(state.grounded)} lift${lift?.x.toFixed(2)} safe${Number(state.safeReturn)}`);
            gapMove = lift && state.x > lift.x + movingDef.width / 2 - 0.25 ? 0 : 1;
            const onLift = state.grounded && lift !== undefined
              && Math.abs(state.y - (lift.y + movingDef.height / 2 + PLAYER_RADIUS)) < 0.24
              && Math.abs(state.x - lift.x) < movingDef.width / 2 + 0.1;
            if (onLift) { gapStage = 'ride'; movingPlatformLanded = true; debug.push(`landed@${i}:${state.x.toFixed(2)},${state.y.toFixed(2)},lift${lift?.x.toFixed(2)}`); }
          } else if (gapStage === 'ride') {
            gapMove = 1;
            if (lift && state.x >= gap.endX - 3.0 && lift.x >= gap.endX - 4.0) {
              gapStage = 'charge-exit';
              charging = true;
            }
          } else if (gapStage === 'charge-exit') {
            gapMove = 0;
            gapHeld = state.springCharge < 0.84;
            if (!gapHeld && state.springCharge >= 0.84) {
              gapReleased = true;
              gapStage = 'air-exit';
            }
          } else if (gapStage === 'air-exit') {
            gapMove = 1;
            if (state.x >= gap.endX - PLAYER_RADIUS && state.y >= 0.2) {
              gapStage = 'complete';
              charging = false;
              inFlight = false;
            }
          }
        }
      }

      const simpleGap = !movingDef ? level.gaps[simpleGapIndex] : undefined;
      let simpleGapAction = false;
      if (simpleGap && !handlingGap) {
        const preGap = obstacles.filter((obstacle) => obstacle.x + obstacle.width / 2 < simpleGap.startX);
        if (preGap.every((obstacle) => obstaclesPassed.has(obstacle.id)) && state.x >= simpleGap.startX - 1.5) {
          const wetBridge = (level.wetSurfaces ?? []).some((surface) => surface.x - surface.width / 2 <= simpleGap.startX + 0.15
            && surface.x + surface.width / 2 >= simpleGap.endX - 0.15);
          const preferred = simpleGap.endX - simpleGap.startX <= 1.65 ? 'normal'
            : wetBridge && level.allowedForms.includes('ice') ? 'ice'
              : level.allowedForms.includes('balloon') ? 'balloon' : 'normal';
          if (session.transformations.current !== preferred) {
            lastSnapshot = session.step({ moveX: 0, springHeld: false, springReleased: false, transform: preferred === 'normal' ? 'normal' : 'next' });
            if (lastSnapshot.transformResult === 'started') {
              for (let transition = 0; transition < 23; transition += 1) lastSnapshot = session.step({ moveX: 0, springHeld: false, springReleased: false });
            }
            continue;
          }
          handlingGap = true;
          gapMove = state.x >= simpleGap.startX - 1.6 ? 1 : 0;
          simpleGapAction = gapMove > 0 && state.x >= simpleGap.startX - 1.5 && state.grounded && preferred === 'normal';
          if (state.x >= simpleGap.endX + .4 && (state.grounded || preferred === 'balloon')) {
            simpleGapIndex += 1;
            handlingGap = false;
            simpleGapAction = false;
          }
        }
      }

      if (handlingGap) {
        lastSnapshot = session.step({ moveX: gapMove, springHeld: gapHeld, springReleased: gapReleased, actionPressed: simpleGapAction });
        if (lastSnapshot.phase === 'won' || lastSnapshot.phase === 'timeout') break;
        continue;
      }

      if (target?.routeType === 'platform' && target.grippable
        && state.y > target.y + target.height / 2 + PLAYER_RADIUS
        && state.x > target.x + target.width / 2 + PLAYER_RADIUS + 0.08) {
        obstaclesPassed.add(target.id);
        target = obstacles.find((obstacle) => !obstaclesPassed.has(obstacle.id));
        charging = false;
        inFlight = false;
      }
      if (target && target.routeType !== 'rope-anchor' && state.x > target.x + target.width / 2 + PLAYER_RADIUS + 0.08) {
        obstaclesPassed.add(target.id);
        target = obstacles.find((obstacle) => !obstaclesPassed.has(obstacle.id));
        charging = false;
        inFlight = false;
      }

      let moveX = 1;
      let springHeld = false;
      let springReleased = false;
      let ropeActionHeld = false;
      let ropeActionPressed = false;
      if (target?.routeType === 'hazard') {
        moveX = 1;
      } else if (target?.routeType === 'current') {
        moveX = 1;
      } else if (target?.routeType === 'circuit' || target?.routeType === 'circuit-gate') {
        moveX = 1;
      } else if (target?.routeType === 'giant-block' || target?.routeType === 'giant-plate' || target?.routeType === 'giant-gate' || target?.routeType === 'cracked-floor' || target?.routeType === 'porous-filter') {
        moveX = 1;
      } else if (target?.routeType === 'rope-anchor') {
        const anchorUsed = state.ropeAnchorsUsed.includes(target.id);
        const reach = target.reach ?? 7;
        // Tap the first available anchor, then let go and carry the swing forward.
        // Holding every hook keeps the player circling beneath it indefinitely.
        ropeActionHeld = session.transformations.current === 'rope' && !anchorUsed
          && Math.hypot(state.x - target.x, state.y - target.y) <= Math.min(reach, 5.4);
        ropeActionPressed = ropeActionHeld && state.ropeAnchorId === null;
      } else if (target?.routeType === 'platform' && ['low-ceiling', 'flat-slot', 'mini-slot', 'liquid-tube'].includes(target.passage ?? '')) {
        moveX = 1;
      } else if (session.transformations.current === 'balloon') {
        moveX = 1;
      } else if (session.transformations.current === 'rubber' && !rubberLauncherTarget) {
        moveX = 1;
      } else if (session.transformations.current === 'grip') {
        moveX = 1;
      } else if (target?.routeType === 'platform') {
        const leftEdge = target.x - target.width / 2;
        const gap = leftEdge - (state.x + PLAYER_RADIUS);
        if (inFlight && state.grounded) {
          if (state.x > target.x + target.width / 2 + PLAYER_RADIUS) {
            obstaclesPassed.add(target.id);
            target = obstacles.find((obstacle) => !obstaclesPassed.has(obstacle.id));
          } else {
            inFlight = false;
            charging = false;
          }
        }
        if (target?.routeType === 'platform' && !inFlight && state.grounded && gap <= 2.0 && state.x < leftEdge + target.width / 2) {
          charging = true;
        }
        if (charging && state.springCharge < 0.84) springHeld = true;
        else if (charging && state.springCharge >= 0.84) {
          springReleased = true;
          charging = false;
          inFlight = true;
        }
        if (springHeld || springReleased) moveX = 1;
      }

      const usingGrip = session.transformations.current === 'grip' || session.transformations.current === 'rubber' && target?.routeType === 'platform' && target.grippable === true;
      const targetIsVerticalGrip = target?.routeType === 'platform' && target.grippable && target.height > target.width;
      const targetIsHorizontalGrip = target?.routeType === 'platform' && target.grippable && target.width > target.height;
      const verticalGripStillOverhead = level.platforms.some((platform) => platform.grippable && platform.height > platform.width
        && Math.abs(state.x - platform.x) <= platform.width / 2 + PLAYER_RADIUS + 0.12
        && state.y <= platform.y + platform.height / 2 + PLAYER_RADIUS + 0.12);
      const moveOverHorizontalGrip = targetIsHorizontalGrip && target !== undefined
        && state.y < target.y + target.height / 2 + PLAYER_RADIUS + 0.02;
      const holdGrip = usingGrip && target?.routeType === 'platform' && target.grippable === true
        && !(session.transformations.current === 'rubber' && state.y >= target.y + target.height / 2 + PLAYER_RADIUS * .7);
      const circuitBranchHint = target?.routeType === 'circuit'
        ? level.intendedRoute.find((step) => step.startsWith(`circuit:${target.id}:`))?.split(':').at(-1)
        : undefined;
      let moveY = circuitBranchHint === 'upper' ? 1 : circuitBranchHint === 'lower' ? -1
        : usingGrip && (targetIsVerticalGrip || verticalGripStillOverhead) ? 1
        : usingGrip && moveOverHorizontalGrip ? 1 : 0;
      if (session.transformations.current === 'balloon' && state.x >= level.goal.x - 6.5) {
        const routeCeilingCleared = level.platforms.every((platform) => obstaclesPassed.has(platform.id));
        if (routeCeilingCleared) {
          moveX = state.x < level.goal.x - 1.1 ? 1 : 0;
          moveY = -1;
        }
      }
      const rubberRelease = session.transformations.current === 'rubber' && state.clinging && target?.routeType === 'platform' && target.grippable === true
        && state.y >= target.y + target.height / 2 + PLAYER_RADIUS * .7;
      const naturalJump = session.transformations.current === 'normal' && target?.routeType === 'platform' && target.passage === 'natural-jump'
        && state.grounded && state.x >= target.x - target.width / 2 - 1.0;
      const stoneSmash = session.transformations.current === 'stone' && target?.routeType === 'cracked-floor'
        && Math.abs(state.x - target.x) <= target.width / 2 + PLAYER_RADIUS + .3;
      lastSnapshot = session.step({ moveX, moveY, springHeld: springHeld || holdGrip || ropeActionHeld, springReleased, actionPressed: ropeActionPressed || rubberRelease || naturalJump || stoneSmash });
      if (lastSnapshot.phase === 'won' || lastSnapshot.phase === 'timeout') break;
    }

    const finalState = session.simulation.snapshot();
    return {
      id: level.id,
      phase: session.phase,
      elapsedMs: session.elapsedMs,
      rank: session.rank(),
      requiredFormsUsed,
      obstaclesPassed: [...obstaclesPassed],
      circuitNodesReached: finalState.circuitNodesReached,
      giantGatesOpen: finalState.giantGatesOpen,
      splitPressurePlates: finalState.splitPressurePlates,
      splitGatesOpen: finalState.splitGatesOpen,
      crackedFloorsBroken: finalState.crackedFloorsBroken,
      porousFiltersPassed: finalState.porousFiltersPassed,
      ropeAnchorId: finalState.ropeAnchorId,
      ropeAnchorsUsed: finalState.ropeAnchorsUsed,
      pushableBlockPositions: finalState.pushableBlockPositions,
      gatesOpened: [...gatesOpened],
      movingPlatformTravel: [...movingPositions.values()].map((positions) => positions.length > 1 ? Math.max(...positions) - Math.min(...positions) : 0),
      movingPlatformLanded,
      gapCrossed: gapStage === 'complete',
      debug,
      finalX: finalState.x,
      finalY: finalState.y,
      finalForm: session.transformations.current,
      finalSplitBodies: finalState.splitBodies,
    };
  } finally {
    session.simulation.dispose();
  }
}
