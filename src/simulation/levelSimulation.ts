import type * as RapierTypes from '@dimforge/rapier2d-compat';
import type { LevelDefinition, CircuitGate, CircuitNode, CrackedFloor, FormId, GiantGate, GiantPressurePlate, GravityZone, Hazard, IceBlock, MagneticObject, MagneticPolarity, MovingPlatform, PorousFilter, PushableBlock, RopeAnchor, SplitGate, SplitPressurePlate, ThermalGate, ThermalSensor, TimedGate, WetSurface } from '../levels/types';
import { fitsPocket, isCompactPassage, pocketThroat } from '../levels/passages';

export const FIXED_DT = 1 / 120;
export const PLAYER_RADIUS = 0.38;
const MOVE_SPEED: Record<FormId, number> = {
  normal: 8, spring: 7.15, mini: 6.7, sheet: 5.8, stone: 4.1, liquid: 4.9, balloon: 3.9,
  grip: 6.4, rubber: 5.8, ball: 10.2, ice: 5.6, fire: 6.2, glider: 5.5, magnet: 5.6,
  spark: 3.3, giant: 3.35, gas: 4.25, rope: 5.1, parachute: 2.2, split: 6.4,
};

export interface SimulationInput {
  moveX: number;
  moveY?: number;
  springHeld: boolean;
  springReleased: boolean;
  jumpPressed?: boolean;
  gripHeld?: boolean;
  rubberActionHeld?: boolean;
  magnetActionHeld?: boolean;
  ropeActionHeld?: boolean;
  ropeActionPressed?: boolean;
  stoneSmashPressed?: boolean;
}

export interface PlayerSnapshot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  grounded: boolean;
  springCharge: number;
  stoneSmashMs: number;
  liquidInsideTube: boolean;
  goal: boolean;
  safeReturn: boolean;
  clinging: boolean;
  damageFlashMs: number;
  health: number;
  environmentalFrontX: number | null;
  movingPlatformPositions: Array<{ id: string; x: number; y: number }>;
  frozenSurfaces: Record<string, boolean>;
  meltedIceBlocks: Record<string, boolean>;
  thermalSensors: Record<string, boolean>;
  thermalGatesOpen: Record<string, boolean>;
  magneticObjectsActive: Record<string, boolean>;
  magneticPolarity: MagneticPolarity;
  circuitActive: boolean;
  circuitNodeId: string | null;
  circuitNodesReached: string[];
  circuitGatesOpen: Record<string, boolean>;
  pushableBlockPositions: Array<{ id: string; x: number; y: number; docked: boolean }>;
  giantPressurePlates: Record<string, boolean>;
  giantGatesOpen: Record<string, boolean>;
  crackedFloorsBroken: Record<string, boolean>;
  porousFiltersPassed: Record<string, boolean>;
  ropeAnchorId: string | null;
  ropeLength: number | null;
  ropeAnchorsUsed: string[];
  splitBodies: Array<{ x: number; y: number; focused: boolean }>;
  splitPressurePlates: Record<string, boolean>;
  splitGatesOpen: Record<string, boolean>;
  gateOpen: Record<string, boolean>;
  gateClosing: Record<string, boolean>;
}

type RapierApi = typeof import('@dimforge/rapier2d-compat');
let rapierModule: RapierApi | null = null;
let rapierReady: Promise<void> | null = null;

export async function ensureRapier(): Promise<void> {
  rapierReady ??= (async () => {
    const module = await import('@dimforge/rapier2d-compat');
    await module.init();
    rapierModule = module;
  })();
  await rapierReady;
}

function rapier(): RapierApi {
  if (!rapierModule) throw new Error('Rapier todavía no fue inicializado.');
  return rapierModule;
}

export function playerHalfHeight(form: FormId): number {
  if (form === 'mini') return 0.22;
  if (form === 'sheet') return 0.116;
  // Rapier's round-cuboid half extents exclude its rounding border, so include
  // the border when keeping the feet anchored during a form change.
  if (form === 'liquid') return 0.18;
  if (form === 'balloon') return 0.50;
  if (form === 'stone') return 0.48;
  if (form === 'giant') return 0.68;
  if (form === 'gas') return 0.27;
  if (form === 'rope') return 0.34;
  if (form === 'parachute') return 0.26;
  if (form === 'rubber') return 0.36;
  if (form === 'ball') return 0.40;
  if (form === 'glider') return 0.23;
  return PLAYER_RADIUS;
}

function playerHalfWidth(form: FormId): number {
  if (form === 'mini') return 0.22;
  if (form === 'sheet') return 0.55;
  if (form === 'liquid') return 0.40;
  if (form === 'balloon') return 0.40;
  if (form === 'stone') return 0.48;
  if (form === 'giant') return 0.68;
  if (form === 'gas') return 0.27;
  if (form === 'rope') return 0.34;
  if (form === 'parachute') return 0.36;
  if (form === 'rubber') return 0.36;
  if (form === 'ball') return 0.40;
  if (form === 'glider') return 0.64;
  return PLAYER_RADIUS;
}

const SPLIT_FAMILY_MASK = 0b1111;

function splitCollisionGroups(index: number): number {
  const membership = 1 << Math.min(3, index);
  const filter = (~SPLIT_FAMILY_MASK) & 0xffff;
  return (membership << 16) | filter;
}

function playerColliderDesc(form: FormId, RAPIER: RapierApi): RapierTypes.ColliderDesc {
  if (form === 'mini') return RAPIER.ColliderDesc.ball(0.22);
  if (form === 'sheet') return RAPIER.ColliderDesc.roundCuboid(0.515, 0.081, 0.035);
  if (form === 'stone') return RAPIER.ColliderDesc.ball(0.48);
  if (form === 'giant') return RAPIER.ColliderDesc.ball(0.68);
  if (form === 'gas') return RAPIER.ColliderDesc.ball(0.27);
  if (form === 'rope') return RAPIER.ColliderDesc.ball(0.34);
  if (form === 'parachute') return RAPIER.ColliderDesc.roundCuboid(0.28, 0.18, 0.08);
  if (form === 'rubber') return RAPIER.ColliderDesc.ball(0.36);
  if (form === 'ball') return RAPIER.ColliderDesc.ball(0.40);
  if (form === 'glider') return RAPIER.ColliderDesc.roundCuboid(0.54, 0.16, 0.07);
  if (form === 'liquid') return RAPIER.ColliderDesc.roundCuboid(0.32, 0.12, 0.05);
  if (form === 'balloon') return RAPIER.ColliderDesc.roundCuboid(0.32, 0.42, 0.08);
  if (form === 'grip') return RAPIER.ColliderDesc.roundCuboid(0.30, 0.30, 0.08);
  return RAPIER.ColliderDesc.ball(PLAYER_RADIUS);
}

function playerShape(form: FormId, RAPIER: RapierApi): RapierTypes.Shape {
  if (form === 'mini') return new RAPIER.Ball(0.22);
  if (form === 'sheet') return new RAPIER.RoundCuboid(0.515, 0.081, 0.035);
  if (form === 'stone') return new RAPIER.Ball(0.48);
  if (form === 'giant') return new RAPIER.Ball(0.68);
  if (form === 'gas') return new RAPIER.Ball(0.27);
  if (form === 'rope') return new RAPIER.Ball(0.34);
  if (form === 'parachute') return new RAPIER.RoundCuboid(0.28, 0.18, 0.08);
  if (form === 'rubber') return new RAPIER.Ball(0.36);
  if (form === 'ball') return new RAPIER.Ball(0.40);
  if (form === 'glider') return new RAPIER.RoundCuboid(0.54, 0.16, 0.07);
  if (form === 'liquid') return new RAPIER.RoundCuboid(0.32, 0.12, 0.05);
  if (form === 'balloon') return new RAPIER.RoundCuboid(0.32, 0.42, 0.08);
  if (form === 'grip') return new RAPIER.RoundCuboid(0.30, 0.30, 0.08);
  return new RAPIER.Ball(PLAYER_RADIUS);
}

function baseGravityScale(form: FormId): number {
  return form === 'liquid' ? 0.58 : form === 'balloon' ? -0.1 : form === 'gas' ? 0.42 : form === 'spark' ? 0.72 : form === 'parachute' ? 0.3 : 1;
}

interface MovingRuntime {
  definition: MovingPlatform;
  body: RapierTypes.RigidBody;
}

interface WetSurfaceRuntime {
  definition: WetSurface;
  collider: RapierTypes.Collider;
}

interface IceBlockRuntime {
  definition: IceBlock;
  collider: RapierTypes.Collider;
  melted: boolean;
}

interface ThermalSensorRuntime {
  definition: ThermalSensor;
  active: boolean;
}

interface ThermalGateRuntime {
  definition: ThermalGate;
  collider: RapierTypes.Collider;
}

interface MagneticObjectRuntime {
  definition: MagneticObject;
  active: boolean;
}

interface CircuitGateRuntime {
  definition: CircuitGate;
  collider: RapierTypes.Collider;
  open: boolean;
}

interface PushableBlockRuntime {
  definition: PushableBlock;
  body: RapierTypes.RigidBody;
  collider: RapierTypes.Collider;
  docked: boolean;
}

interface GiantGateRuntime {
  definition: GiantGate;
  collider: RapierTypes.Collider;
  open: boolean;
}

interface GiantPlateRuntime {
  definition: GiantPressurePlate;
  pressed: boolean;
}

interface CrackedFloorRuntime {
  definition: CrackedFloor;
  collider: RapierTypes.Collider;
  broken: boolean;
}

interface GateRuntime {
  definition: TimedGate;
  collider: RapierTypes.Collider;
  open: boolean;
}

interface ElasticPlatformRuntime {
  definition: LevelDefinition['platforms'][number];
  collider: RapierTypes.Collider;
  bounced: boolean;
}

interface PorousFilterRuntime {
  definition: PorousFilter;
  collider: RapierTypes.Collider;
  enteredFromLeft: boolean | null;
  passed: boolean;
}

interface RopeAnchorRuntime {
  definition: RopeAnchor;
}

interface SplitBodyRuntime {
  body: RapierTypes.RigidBody;
  collider: RapierTypes.Collider;
}

interface SplitPlateRuntime {
  definition: SplitPressurePlate;
  active: boolean;
}

interface SplitGateRuntime {
  definition: SplitGate;
  collider: RapierTypes.Collider;
  open: boolean;
}

export class LevelSimulation {
  readonly world: RapierTypes.World;
  readonly playerBody: RapierTypes.RigidBody;
  playerCollider: RapierTypes.Collider;
  readonly eventQueue: RapierTypes.EventQueue;
  readonly moving: MovingRuntime[] = [];
  readonly elasticPlatforms: ElasticPlatformRuntime[] = [];
  readonly porousFilters: PorousFilterRuntime[] = [];
  readonly ropeAnchors: RopeAnchorRuntime[] = [];
  readonly gravityZones: GravityZone[] = [];
  readonly splitBodies: SplitBodyRuntime[] = [];
  readonly splitPlates: SplitPlateRuntime[] = [];
  readonly splitGates: SplitGateRuntime[] = [];
  readonly wetSurfaceRuntimes: WetSurfaceRuntime[] = [];
  readonly iceBlockRuntimes: IceBlockRuntime[] = [];
  readonly thermalSensorRuntimes: ThermalSensorRuntime[] = [];
  readonly thermalGateRuntimes: ThermalGateRuntime[] = [];
  readonly magneticObjects: MagneticObjectRuntime[] = [];
  readonly circuitGates: CircuitGateRuntime[] = [];
  readonly pushableBlocks: PushableBlockRuntime[] = [];
  readonly giantGates: GiantGateRuntime[] = [];
  readonly giantPressurePlates: GiantPlateRuntime[] = [];
  readonly crackedFloors: CrackedFloorRuntime[] = [];
  readonly gates: GateRuntime[] = [];
  readonly hazards: Hazard[];
  elapsedSeconds = 0;
  health = 100;
  environmentalFrontX: number | null = null;
  damageFlashMs = 0;
  springCharge = 0;
  stoneSmashMs = 0;
  private jumpBufferSeconds = 0;
  private rubberBounceArmed = false;
  launched = false;
  grounded = false;
  goalReached = false;
  safeReturned = false;
  private clinging = false;
  private disposed = false;
  private currentForm: FormId = 'normal';
  private magneticPolarity: MagneticPolarity = 1;
  private magnetActionWasHeld = false;
  private circuitNodeId: string | null = null;
  private circuitTargetId: string | null = null;
  private readonly circuitNodesReached = new Set<string>();
  private readonly ropeAnchorsUsed = new Set<string>();
  private ropeAnchorId: string | null = null;
  private ropeLength: number | null = null;
  private ropeWaitForActionRelease = false;
  private splitFocusIndex = 0;
  private splitFocusAxis = 0;
  private colliderHalfHeight = PLAYER_RADIUS;
  private readonly hazardCooldowns = new Map<string, number>();
  private readonly pocketColliders: RapierTypes.Collider[] = [];
  private damageImmunityMs = 0;

  private constructor(readonly level: LevelDefinition, initialHealth = 100) {
    const RAPIER = rapier();
    this.world = new RAPIER.World({ x: 0, y: -18 });
    this.eventQueue = new RAPIER.EventQueue(true);
    this.hazards = level.hazards ?? [];
    this.health = Math.min(100, Math.max(0, initialHealth));
    this.environmentalFrontX = level.environmentalFront?.startX ?? null;
    this.world.timestep = FIXED_DT;
    this.world.numSolverIterations = 8;

    const floorRanges: Array<[number, number]> = [];
    let floorCursor = -10;
    for (const gap of [...level.gaps].sort((a, b) => a.startX - b.startX)) {
      if (gap.startX > floorCursor) floorRanges.push([floorCursor, gap.startX]);
      floorCursor = Math.max(floorCursor, gap.endX);
    }
    if (floorCursor < level.worldWidth + 10) floorRanges.push([floorCursor, level.worldWidth + 10]);
    for (const [start, end] of floorRanges) {
      if (end <= start) continue;
      const floorBody = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
      this.world.createCollider(
        RAPIER.ColliderDesc.cuboid((end - start) / 2, 0.4).setTranslation((start + end) / 2, -0.4).setFriction(1).setRestitution(0.04).setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Max),
        floorBody,
      );
    }

    for (const platform of level.platforms) {
      const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
      if (platform.passage === 'liquid-tube') {
        const clearance = 0.42;
        const roofHeight = Math.max(0.22, platform.height - clearance);
        const top = platform.y + platform.height / 2;
        this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(platform.width / 2, roofHeight / 2)
            .setTranslation(platform.x, top - roofHeight / 2).setFriction(0.9), body,
        );
        continue;
      }
      const collider = this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(platform.width / 2, platform.height / 2)
          .setTranslation(platform.x, platform.y)
          .setFriction(platform.elastic ? 0.06 : 1)
          .setRestitution(platform.elastic ? 0.96 : 0.04)
          .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Max),
        body,
      );
      if (platform.rubberLaunch) this.elasticPlatforms.push({ definition: platform, collider, bounced: false });
      if (isCompactPassage(platform)) {
        const throat = pocketThroat(platform);
        this.pocketColliders.push(this.world.createCollider(
          RAPIER.ColliderDesc.cuboid(throat.width / 2, throat.height / 2).setTranslation(throat.x, throat.y), body,
        ));
      }
    }

    for (const ramp of level.ramps ?? []) {
      const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
      const vertices = ramp.direction === 'up-right'
        ? new Float32Array([-ramp.width / 2, -ramp.height / 2, ramp.width / 2, -ramp.height / 2, ramp.width / 2, ramp.height / 2])
        : new Float32Array([-ramp.width / 2, -ramp.height / 2, ramp.width / 2, -ramp.height / 2, -ramp.width / 2, ramp.height / 2]);
      const collider = RAPIER.ColliderDesc.convexHull(vertices);
      if (!collider) throw new Error(`No se pudo construir la rampa ${ramp.id}.`);
      this.world.createCollider(collider.setTranslation(ramp.x, ramp.y).setFriction(0.72), body);
    }

    for (const surface of level.wetSurfaces ?? []) {
      const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
      const collider = this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(surface.width / 2, surface.height / 2)
          .setTranslation(surface.x, surface.y)
          .setFriction(0.035)
          .setFrictionCombineRule(RAPIER.CoefficientCombineRule.Min)
          .setRestitution(0.04)
          .setSensor(surface.freezeAsSensor === true),
        body,
      );
      collider.setEnabled(false);
      this.wetSurfaceRuntimes.push({ definition: surface, collider });
    }

    for (const block of level.iceBlocks ?? []) {
      const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
      const collider = this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(block.width / 2, block.height / 2)
          .setTranslation(block.x, block.y)
          .setFriction(0.8),
        body,
      );
      this.iceBlockRuntimes.push({ definition: block, collider, melted: false });
    }

    for (const sensor of level.thermalSensors ?? []) this.thermalSensorRuntimes.push({ definition: sensor, active: false });

    for (const gate of level.thermalGates ?? []) {
      const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
      const collider = this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(gate.width / 2, gate.height / 2)
          .setTranslation(gate.x, gate.y)
          .setFriction(0.8),
        body,
      );
      this.thermalGateRuntimes.push({ definition: gate, collider });
    }

    for (const plate of level.splitPressurePlates ?? []) this.splitPlates.push({ definition: plate, active: false });
    for (const gate of level.splitGates ?? []) {
      const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
      const collider = this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(gate.width / 2, gate.height / 2)
          .setTranslation(gate.x, gate.y)
          .setFriction(0.8),
        body,
      );
      this.splitGates.push({ definition: gate, collider, open: false });
    }

    for (const moving of level.movingPlatforms) {
      const body = this.world.createRigidBody(
        RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(moving.x, moving.y),
      );
      this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(moving.width / 2, moving.height / 2).setFriction(1).setRestitution(0.04).setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Max),
        body,
      );
      this.moving.push({ definition: moving, body });
    }

    for (const gate of level.timedGates) {
      const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
      const collider = this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(gate.width / 2, gate.height / 2)
          .setTranslation(gate.x, gate.y)
          .setFriction(0.8),
        body,
      );
      this.gates.push({ definition: gate, collider, open: false });
    }

    this.playerBody = this.world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(level.spawn.x, level.spawn.y)
        .setCcdEnabled(true)
        .setLinearDamping(0.08),
    );
    this.playerBody.lockRotations(true, true);
    this.playerCollider = this.world.createCollider(
      playerColliderDesc('normal', RAPIER)
        .setDensity(1)
        .setFriction(0.8)
        .setRestitution(0.05)
        .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Max)
        .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS),
      this.playerBody,
    );
    this.playerCollider.setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS);

    const goalBody = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    const goalCollider = this.world.createCollider(
      RAPIER.ColliderDesc.cuboid(level.goal.width / 2, level.goal.height / 2)
        .setTranslation(level.goal.x, level.goal.y)
        .setSensor(true)
        .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS),
      goalBody,
    );
    this.goalHandle = goalCollider.handle;
    for (const definition of level.magneticObjects ?? []) this.magneticObjects.push({ definition, active: false });
    for (const gate of level.circuitGates ?? []) {
      const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
      const collider = this.world.createCollider(
        RAPIER.ColliderDesc.cuboid(gate.width / 2, gate.height / 2).setTranslation(gate.x, gate.y).setFriction(0.8),
        body,
      );
      this.circuitGates.push({ definition: gate, collider, open: false });
    }
    for (const block of level.pushableBlocks ?? []) {
      const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(block.x, block.y));
      const collider = this.world.createCollider(RAPIER.ColliderDesc.cuboid(block.width / 2, block.height / 2).setFriction(0.9), body);
      this.pushableBlocks.push({ definition: block, body, collider, docked: false });
    }
    for (const plate of level.giantPressurePlates ?? []) this.giantPressurePlates.push({ definition: plate, pressed: false });
    for (const gate of level.giantGates ?? []) {
      const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
      const collider = this.world.createCollider(RAPIER.ColliderDesc.cuboid(gate.width / 2, gate.height / 2).setTranslation(gate.x, gate.y).setFriction(0.8), body);
      this.giantGates.push({ definition: gate, collider, open: false });
    }
    for (const floor of level.crackedFloors ?? []) {
      const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
      const collider = this.world.createCollider(RAPIER.ColliderDesc.cuboid(floor.width / 2, floor.height / 2).setTranslation(floor.x, floor.y).setFriction(0.7), body);
      this.crackedFloors.push({ definition: floor, collider, broken: false });
    }
    for (const filter of level.porousFilters ?? []) {
      const body = this.world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
      const collider = this.world.createCollider(RAPIER.ColliderDesc.cuboid(filter.width / 2, filter.height / 2)
        .setTranslation(filter.x, filter.y)
        .setFriction(0.8), body);
      this.porousFilters.push({ definition: filter, collider, enteredFromLeft: null, passed: false });
    }
    for (const anchor of level.ropeAnchors ?? []) this.ropeAnchors.push({ definition: anchor });
    this.gravityZones.push(...(level.gravityZones ?? []));
    this.updateMagneticObjects(0);
  }

  private readonly goalHandle: number;

  static async create(level: LevelDefinition, initialHealth = 100): Promise<LevelSimulation> {
    await ensureRapier();
    return new LevelSimulation(level, initialHealth);
  }

  private allSplitBodies(): RapierTypes.RigidBody[] {
    return [this.playerBody, ...this.splitBodies.map(({ body }) => body)];
  }

  private controlledBody(): RapierTypes.RigidBody {
    if (this.currentForm !== 'split') return this.playerBody;
    return this.allSplitBodies()[this.splitFocusIndex] ?? this.playerBody;
  }

  private updateSplitFocus(axisY: number): void {
    if (Math.abs(axisY) < 0.35) {
      this.splitFocusAxis = 0;
      return;
    }
    if (this.splitFocusAxis !== 0 || Math.abs(axisY) < 0.65) return;
    const count = this.allSplitBodies().length;
    if (count > 1) this.splitFocusIndex = (this.splitFocusIndex + (axisY > 0 ? 1 : count - 1)) % count;
    this.splitFocusAxis = axisY > 0 ? 1 : -1;
  }

  private createSplitBodies(): void {
    const RAPIER = rapier();
    const origin = this.playerBody.translation();
    const count = this.level.splitCount ?? 2;
    for (let index = 1; index < count; index += 1) {
      const body = this.world.createRigidBody(
        RAPIER.RigidBodyDesc.dynamic()
          .setTranslation(origin.x + index * 0.94, origin.y)
          .setGravityScale(0)
          .setCcdEnabled(true)
          .setLinearDamping(0.08),
      );
      body.lockRotations(true, true);
      const collider = this.world.createCollider(
        playerColliderDesc('split', RAPIER)
          .setDensity(1)
          .setFriction(0.8)
          .setRestitution(0.05)
          .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Max)
          .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS)
          .setCollisionGroups(splitCollisionGroups(index)),
        body,
      );
      this.splitBodies.push({ body, collider });
    }
    this.splitFocusIndex = 0;
    this.splitFocusAxis = 0;
  }

  private clearSplitBodies(): void {
    for (const { body } of this.splitBodies) this.world.removeRigidBody(body);
    this.splitBodies.length = 0;
    this.splitFocusIndex = 0;
    this.splitFocusAxis = 0;
  }

  private updateSplitMechanisms(): void {
    const bodies = this.currentForm === 'split' ? this.allSplitBodies() : [];
    for (const plate of this.splitPlates) {
      plate.active = bodies.some((body) => {
        const p = body.translation();
        return Math.abs(p.x - plate.definition.x) <= plate.definition.width / 2 + PLAYER_RADIUS * 0.72
          && Math.abs(p.y - plate.definition.y) <= plate.definition.height / 2 + PLAYER_RADIUS * 0.72;
      });
    }
    for (const gate of this.splitGates) {
      const pressureReady = gate.definition.plateIds.length > 0
        && gate.definition.plateIds.every((id) => this.splitPlates.some((plate) => plate.definition.id === id && plate.active));
      const open = gate.definition.latchWhenOpen === true ? gate.open || pressureReady : pressureReady;
      if (open !== gate.open) {
        gate.open = open;
        gate.collider.setEnabled(!open);
      }
    }
  }

  step(input: SimulationInput, dt = FIXED_DT): PlayerSnapshot {
    this.launched = false;
    this.stoneSmashMs = Math.max(0, this.stoneSmashMs - dt * 1000);
    const wasGrounded = this.grounded;
    const wasClinging = this.clinging;
    if (this.disposed) throw new Error('La simulación ya fue liberada.');
    const axis = Math.max(-1, Math.min(1, input.moveX));
    const axisY = Math.max(-1, Math.min(1, input.moveY ?? 0));
    const previousFocusIndex = this.splitFocusIndex;
    if (this.currentForm === 'split') this.updateSplitFocus(axisY);
    const body = this.controlledBody();
    if (this.currentForm === 'split' && previousFocusIndex !== this.splitFocusIndex) this.refreshGrounded();
    const p = body.translation();
    const v = body.linvel();
    if (this.currentForm === 'split') {
      this.allSplitBodies().forEach((splitBody, index) => {
        if (index === this.splitFocusIndex) return;
        splitBody.setGravityScale(0, true);
        splitBody.setLinvel({ x: 0, y: 0 }, true);
      });
    }
    if (this.currentForm === 'magnet') {
      if (input.magnetActionHeld === true && !this.magnetActionWasHeld) this.magneticPolarity = this.magneticPolarity === 1 ? -1 : 1;
      this.magnetActionWasHeld = input.magnetActionHeld === true;
    } else {
      this.magnetActionWasHeld = false;
    }
    const circuitTraveling = this.currentForm === 'spark' && this.advanceCircuit(input, dt);
    if (this.currentForm === 'spark' && !circuitTraveling) this.tryEnterCircuit();
    const grippingForm = this.currentForm === 'grip' || this.currentForm === 'rubber' && input.rubberActionHeld === true;
    const gripSurface = !circuitTraveling && grippingForm && input.jumpPressed !== true && this.level.platforms.some((platform) =>
      platform.grippable === true
      && Math.abs(p.x - platform.x) <= platform.width / 2 + PLAYER_RADIUS + 0.12
      && Math.abs(p.y - platform.y) <= platform.height / 2 + PLAYER_RADIUS + 0.12);
    this.clinging = gripSurface;
    const gravityZone = this.gravityZones.find((zone) => Math.abs(p.x - zone.x) <= zone.width / 2 && Math.abs(p.y - zone.y) <= zone.height / 2);
    body.setGravityScale(this.currentForm === 'grip' && gripSurface ? 0 : baseGravityScale(this.currentForm) * (gravityZone?.gravityScale ?? 1), true);
    if (circuitTraveling) {
      // Circuit travel is kinematic but still participates in the world step for sensors and gates.
    } else if (gripSurface) {
      body.setLinvel({ x: axis * 2.7, y: axisY * 2.7 }, true);
    } else {
      const formSpeed = !this.grounded && this.currentForm === 'spring' ? 6.05 : MOVE_SPEED[this.currentForm];
      const desiredSpeed = axis * formSpeed;
      const acceleration = this.currentForm === 'ball' ? (this.grounded ? (axis === 0 ? 0.5 : 36) : axis === 0 ? 0.2 : 2)
        : this.currentForm === 'ice' ? (this.grounded ? (axis === 0 ? 0.35 : 13) : axis === 0 ? 0.15 : 3)
          : this.currentForm === 'fire' ? (this.grounded ? (axis === 0 ? 16 : 18) : axis === 0 ? 2 : 7)
            : this.currentForm === 'giant' ? (this.grounded ? (axis === 0 ? 4 : 30) : axis === 0 ? 1.2 : 5)
              : this.currentForm === 'gas' ? (this.grounded ? (axis === 0 ? 1.8 : 6) : axis === 0 ? 0.6 : 1.7)
              : this.currentForm === 'rope' ? (this.grounded ? (axis === 0 ? 5 : 26) : axis === 0 ? 1.8 : 7)
                : this.currentForm === 'parachute' ? (this.grounded ? (axis === 0 ? 8 : 15) : axis === 0 ? 0.8 : 2.4)
        : this.currentForm === 'rubber' ? (this.grounded ? (axis === 0 ? 3 : 12) : 1.2)
        : this.currentForm === 'liquid' ? (this.grounded ? (axis === 0 ? 10 : 9) : 6)
        : this.currentForm === 'balloon' ? (this.grounded ? (axis === 0 ? 5 : 5) : axis === 0 ? 4.5 : 5.2)
          : this.grounded ? (axis === 0 || axis * v.x < 0 ? 46 : 37) : 9;
      let nextSpeed = v.x + Math.min(acceleration * dt, Math.max(-acceleration * dt, desiredSpeed - v.x));
      if (this.currentForm === 'ball') {
        for (const ramp of this.level.ramps ?? []) {
          const withinRamp = p.x >= ramp.x - ramp.width / 2 - PLAYER_RADIUS && p.x <= ramp.x + ramp.width / 2 + PLAYER_RADIUS
            && p.y >= ramp.y - ramp.height / 2 - PLAYER_RADIUS && p.y <= ramp.y + ramp.height / 2 + PLAYER_RADIUS;
          if (!withinRamp) continue;
          const downhillDirection = ramp.direction === 'up-right' ? -1 : 1;
          const slopeAngle = Math.atan(ramp.height / ramp.width);
          nextSpeed += downhillDirection * 18 * Math.sin(slopeAngle) * dt;
        }
      }
      let currentForceX = 0;
      let currentForceY = 0;
      for (const current of this.level.currents ?? []) {
        if (Math.abs(p.x - current.x) <= current.width / 2 && Math.abs(p.y - current.y) <= current.height / 2) {
        const currentGain = this.currentForm === 'gas' ? 2.2 : 1;
        currentForceX += current.forceX * currentGain;
        currentForceY += current.forceY * currentGain;
        }
      }
      const balloonLift = axisY < -0.2 ? -11 : axisY > 0.2 ? 8.5 : 3.8;
      const buoyantSpeed = this.currentForm === 'balloon' ? v.y + balloonLift * dt : v.y;
      const adjustedVerticalSpeed = buoyantSpeed + currentForceY * dt;
      const verticalSpeed = this.currentForm === 'balloon'
        ? Math.max(-3.4, Math.min(3.1, adjustedVerticalSpeed))
        : this.currentForm === 'parachute'
          ? currentForceY === 0 ? Math.max(-2.45, Math.min(1.4, adjustedVerticalSpeed)) : Math.max(-7, Math.min(5.4, adjustedVerticalSpeed))
        : this.currentForm === 'glider'
          ? currentForceY === 0 ? Math.max(-2.25, Math.min(0, v.y)) : Math.max(-7, Math.min(6.5, adjustedVerticalSpeed))
        : currentForceY === 0 ? v.y : Math.max(-12.5, Math.min(12.5, adjustedVerticalSpeed));
      const horizontalLimit = this.currentForm === 'parachute' ? 2.4 : this.currentForm === 'balloon' ? 4.8 : this.currentForm === 'ball' ? 10.2 : this.currentForm === 'ice' ? 7.4 : this.currentForm === 'glider' ? 6.1 : 8.15;
      body.setLinvel({
        x: Math.max(-horizontalLimit, Math.min(horizontalLimit, nextSpeed + currentForceX * dt)),
        y: verticalSpeed,
      }, true);
      if (this.currentForm === 'balloon' && body.translation().y > 10.5) {
        const capped = body.translation();
        const velocity = body.linvel();
        body.setTranslation({ x: capped.x, y: 10.5 }, true);
        if (velocity.y > 0) body.setLinvel({ x: velocity.x, y: 0 }, true);
      }
    }

    this.updateMovingPlatforms(this.elapsedSeconds + dt);
    this.updateTimedGates(this.elapsedSeconds);
    this.updateMagneticObjects(this.elapsedSeconds);

    this.jumpBufferSeconds = input.jumpPressed ? 0.12 : Math.max(0, this.jumpBufferSeconds - dt);
    if (this.currentForm !== 'normal') this.jumpBufferSeconds = 0;
    if (this.jumpBufferSeconds > 0 && this.grounded) {
      body.setLinvel({ x: body.linvel().x, y: 3.8 }, true);
      this.jumpBufferSeconds = 0;
      this.launched = true;
    }
    if (input.jumpPressed && (this.currentForm === 'grip' || this.currentForm === 'rubber') && wasClinging) {
      const launchX = this.currentForm === 'rubber' ? (axis === 0 ? 3.2 : axis * 3.2) : axis < 0 ? 3.2 : -3.2;
      body.setLinvel({ x: launchX, y: 4.1 }, true);
      this.clinging = false;
      this.launched = true;
    }
    if (input.springHeld && this.grounded) this.springCharge = Math.min(0.85, this.springCharge + dt * 2.2);
    if (input.stoneSmashPressed && this.currentForm === 'stone') this.stoneSmashMs = 360;
    if (input.springReleased) {
      if (this.grounded && this.currentForm === 'spring') {
        this.clearSideContactBeforeLaunch();
        const jumpSpeed = 5.8 + (this.springCharge / 0.85) * 6.7;
        const velocity = body.linvel();
        body.setLinvel({ x: velocity.x, y: jumpSpeed }, true);
        this.launched = true;
      }
      this.springCharge = 0;
    }

    if (circuitTraveling) {
      // The circuit owns the velocity while the player traverses its graph.
    } else if (this.currentForm === 'magnet') {
      // Rapier retains user-applied forces until reset; clear the previous
      // magnetic frame before applying this frame's field vector.
      body.resetForces(true);
      body.addForce(this.magneticForce(), true);
    }

    this.updatePushableBlocks(axis, dt);
    this.updateRopeAction(input);

    this.world.step(this.eventQueue);
    this.elapsedSeconds += dt;
    if (this.level.environmentalFront) {
      this.environmentalFrontX = this.level.environmentalFront.startX + this.level.environmentalFront.speed * this.elapsedSeconds;
      if (this.controlledBody().translation().x <= this.environmentalFrontX + PLAYER_RADIUS) this.health = 0;
    }
    this.refreshGrounded();
    if (this.currentForm === 'rubber' && this.grounded && (!wasGrounded || this.rubberBounceArmed)) {
      const velocity = this.controlledBody().linvel();
      this.controlledBody().setLinvel({ x: Math.abs(velocity.x) < 2.8 ? (axis || 1) * 2.8 : velocity.x, y: Math.max(velocity.y, 5.2) }, true);
      this.launched = true;
      this.rubberBounceArmed = false;
    }
    if (this.currentForm === 'rubber' && !this.grounded) this.rubberBounceArmed = true;
    this.updateSplitMechanisms();
    this.drainGoalEvents();
    this.updateMeltableIceBlocks();
    this.updateThermalSensors();
    this.updateGiantPressurePlates();
    this.updateCrackedFloors(input.stoneSmashPressed === true);
    this.updateDockedBlocks();
    this.updateElasticBounces();
    this.updatePorousFilters();
    this.updateRopeConstraint();
    this.updateHazards(dt);
    this.checkSafeReturn();
    return this.snapshot();
  }

  applyForm(form: FormId): void {
    if (form === this.currentForm) return;
    const halfHeight = playerHalfHeight(form);
    const sourceBody = this.controlledBody();
    const position = sourceBody.translation();
    const velocity = sourceBody.linvel();
    const wasSplit = this.currentForm === 'split';
    if (wasSplit) {
      this.clearSplitBodies();
      this.playerBody.setTranslation(position, true);
      this.playerBody.setLinvel(velocity, true);
      this.playerCollider.setCollisionGroups(0xffffffff);
    }
    this.world.removeCollider(this.playerCollider, true);
    this.playerBody.setTranslation({ x: position.x, y: position.y + halfHeight - this.colliderHalfHeight }, true);
    this.colliderHalfHeight = halfHeight;
    this.currentForm = form;
    for (const collider of this.pocketColliders) collider.setEnabled(!fitsPocket(form));
    if (form !== 'rope') this.releaseRope();
    if (form !== 'rope') this.ropeWaitForActionRelease = false;
    for (const surface of this.wetSurfaceRuntimes) {
      surface.collider.setEnabled(form === 'ice');
      surface.collider.setSensor(surface.definition.freezeAsSensor === true);
    }
    // Some marked fiber launchers are crossed as a sensor, then receive a controlled
    // launch below; other forms keep the fiber as a solid obstacle.
    for (const platform of this.elasticPlatforms) platform.collider.setSensor(form === 'rubber' && platform.definition.rubberLaunch === true);
    for (const filter of this.porousFilters) filter.collider.setSensor(form === 'gas');
    const gravityZone = this.gravityZones.find((zone) => Math.abs(position.x - zone.x) <= zone.width / 2 && Math.abs(position.y - zone.y) <= zone.height / 2);
    this.playerBody.setGravityScale(baseGravityScale(form) * (gravityZone?.gravityScale ?? 1), true);
    const RAPIER = rapier();
    this.playerCollider = this.world.createCollider(
      playerColliderDesc(form, RAPIER)
        .setDensity(form === 'ball' ? 2.2 : form === 'giant' ? 4 : form === 'gas' ? 0.2 : 1)
        .setFriction(form === 'stone' ? 0.95 : form === 'giant' ? 0.72 : form === 'gas' ? 0.12 : form === 'liquid' ? 0.32 : form === 'balloon' ? 0.16 : form === 'rubber' || form === 'rope' || form === 'parachute' ? 0.24 : form === 'ball' || form === 'ice' ? 0.035 : form === 'fire' ? 0.55 : form === 'glider' ? 0.16 : form === 'magnet' ? 0.42 : 0.8)
        .setFrictionCombineRule(form === 'ball' || form === 'ice' || form === 'glider' ? RAPIER.CoefficientCombineRule.Min : RAPIER.CoefficientCombineRule.Average)
        .setRestitution(form === 'rubber' ? 0.92 : 0.05)
        .setRestitutionCombineRule(RAPIER.CoefficientCombineRule.Max)
        .setActiveEvents(RAPIER.ActiveEvents.COLLISION_EVENTS),
      this.playerBody,
    );
    if (form === 'split') {
      this.playerCollider.setCollisionGroups(splitCollisionGroups(0));
      this.createSplitBodies();
    }
  }

  canApplyForm(form: FormId): boolean {
    if (form === this.currentForm) return true;
    if (this.circuitNodeId !== null || this.circuitTargetId !== null) return false;
    if (form === 'split') {
      const count = this.level.splitCount ?? 0;
      if (count < 2 || count > 4 || (this.level.splitMergeZones?.length ?? 0) === 0) return false;
      const position = this.playerBody.translation();
      for (let index = 1; index < count; index += 1) {
        const x = position.x + index * 0.94;
        if (x > this.level.worldWidth - PLAYER_RADIUS) return false;
        const y = position.y + playerHalfHeight('split') - this.colliderHalfHeight + 0.09;
        const clear = this.world.intersectionWithShape(
          { x, y }, 0, playerShape('split', rapier()), undefined, undefined, undefined, this.playerBody,
          (collider) => !collider.isSensor(),
        ) === null;
        if (!clear) return false;
      }
    }
    const splitColliders = this.splitBodies.map(({ collider }) => collider.handle);
    if (this.currentForm === 'split' && form !== 'split') {
      const bodies = this.allSplitBodies();
      const canMerge = (this.level.splitMergeZones ?? []).some((zone) => bodies.every((body) => {
        const p = body.translation();
        return Math.abs(p.x - zone.x) <= zone.width / 2 && Math.abs(p.y - zone.y) <= zone.height / 2;
      }));
      if (!canMerge) return false;
    }
    const halfHeight = playerHalfHeight(form);
    const source = this.controlledBody();
    const position = source.translation();
    const anchored = { x: position.x, y: position.y + halfHeight - this.colliderHalfHeight + 0.08 };
    if (!fitsPocket(form) && this.level.platforms.some((platform) => {
      if (!isCompactPassage(platform)) return false;
      const throat = pocketThroat(platform);
      return Math.abs(anchored.x - throat.x) < throat.width / 2 + playerHalfWidth(form)
        && anchored.y - halfHeight - .08 < throat.height;
    })) return false;
    if (form === 'glider') {
      const colliders = [
        ...this.level.platforms,
        ...(this.level.iceBlocks ?? []).filter((block) => this.iceBlockRuntimes.find((runtime) => runtime.definition.id === block.id)?.melted !== true),
        ...(this.level.thermalGates ?? []).filter((gate) => this.thermalGateRuntimes.find((runtime) => runtime.definition.id === gate.id)?.collider.isEnabled()),
      ];
      if (colliders.some((obstacle) => Math.abs(anchored.x - obstacle.x) < 0.61 + obstacle.width / 2
        && Math.abs(anchored.y - obstacle.y) < 0.23 + obstacle.height / 2)) return false;
    }
    const RAPIER = rapier();
    return this.world.intersectionWithShape(
      anchored,
      0,
      playerShape(form, RAPIER),
      undefined,
      undefined,
      undefined,
      source,
      (collider) => {
        if (splitColliders.includes(collider.handle)) return false;
        if (fitsPocket(form) && this.pocketColliders.some((gate) => gate.handle === collider.handle)) return false;
        const porousFilter = this.porousFilters.some((filter) => filter.collider.handle === collider.handle);
        return porousFilter ? form !== 'gas' : !collider.isSensor();
      },
    ) === null;
  }

  snapshot(): PlayerSnapshot {
    const body = this.controlledBody();
    const position = body.translation();
    const velocity = body.linvel();
    return {
      x: position.x,
      y: position.y,
      vx: velocity.x,
      vy: velocity.y,
      grounded: this.grounded,
      springCharge: this.springCharge,
      stoneSmashMs: this.stoneSmashMs,
      liquidInsideTube: this.currentForm === 'liquid' && this.level.platforms.some((platform) => platform.passage === 'liquid-tube'
        && Math.abs(position.x - platform.x) < platform.width / 2 - 0.1 && position.y <= .66 && position.y >= -0.2),
      goal: this.goalReached,
      safeReturn: this.safeReturned,
      clinging: this.clinging,
      damageFlashMs: this.damageFlashMs,
      health: this.health,
      environmentalFrontX: this.environmentalFrontX,
      movingPlatformPositions: this.moving.map(({ definition, body }) => {
        const p = body.translation();
        return { id: definition.id, x: p.x, y: p.y };
      }),
      frozenSurfaces: Object.fromEntries(this.wetSurfaceRuntimes.map(({ definition, collider }) => [definition.id, collider.isEnabled()])),
      meltedIceBlocks: Object.fromEntries(this.iceBlockRuntimes.map(({ definition, melted }) => [definition.id, melted])),
      thermalSensors: Object.fromEntries(this.thermalSensorRuntimes.map(({ definition, active }) => [definition.id, active])),
      thermalGatesOpen: Object.fromEntries(this.thermalGateRuntimes.map(({ definition, collider }) => [definition.id, !collider.isEnabled()])),
      magneticObjectsActive: Object.fromEntries(this.magneticObjects.map(({ definition, active }) => [definition.id, active])),
      magneticPolarity: this.magneticPolarity,
      circuitActive: this.circuitNodeId !== null || this.circuitTargetId !== null,
      circuitNodeId: this.circuitNodeId,
      circuitNodesReached: [...this.circuitNodesReached],
      circuitGatesOpen: Object.fromEntries(this.circuitGates.map(({ definition, open }) => [definition.id, open])),
      pushableBlockPositions: this.pushableBlocks.map(({ definition, body, docked }) => ({ id: definition.id, x: body.translation().x, y: body.translation().y, docked })),
      giantPressurePlates: Object.fromEntries(this.giantPressurePlates.map(({ definition, pressed }) => [definition.id, pressed])),
      giantGatesOpen: Object.fromEntries(this.giantGates.map(({ definition, open }) => [definition.id, open])),
      crackedFloorsBroken: Object.fromEntries(this.crackedFloors.map(({ definition, broken }) => [definition.id, broken])),
      porousFiltersPassed: Object.fromEntries(this.porousFilters.map(({ definition, passed }) => [definition.id, passed])),
      ropeAnchorId: this.ropeAnchorId,
      ropeLength: this.ropeLength,
      ropeAnchorsUsed: [...this.ropeAnchorsUsed],
      splitBodies: this.currentForm === 'split' ? this.allSplitBodies().map((splitBody, index) => {
        const p = splitBody.translation();
        return { x: p.x, y: p.y, focused: index === this.splitFocusIndex };
      }) : [],
      splitPressurePlates: Object.fromEntries(this.splitPlates.map(({ definition, active }) => [definition.id, active])),
      splitGatesOpen: Object.fromEntries(this.splitGates.map(({ definition, open }) => [definition.id, open])),
      gateOpen: Object.fromEntries(this.gates.map((gate) => [gate.definition.id, gate.open])),
      gateClosing: Object.fromEntries(this.gates.map(({ definition, open }) => {
        const cycle = (this.elapsedSeconds + definition.phase) % definition.periodSeconds;
        return [definition.id, open && cycle >= definition.openSeconds - .35 && cycle < definition.openSeconds];
      })),
    };
  }

  resetPlayer(): void {
    if (this.currentForm !== 'normal') this.applyForm('normal');
    this.playerBody.setTranslation(this.level.spawn, true);
    this.playerBody.setLinvel({ x: 0, y: 0 }, true);
    this.elapsedSeconds = 0;
    this.health = 100;
    this.environmentalFrontX = this.level.environmentalFront?.startX ?? null;
    this.damageImmunityMs = 0;
    this.hazardCooldowns.clear();
    this.springCharge = 0;
    this.jumpBufferSeconds = 0;
    this.launched = false;
    this.grounded = false;
    this.rubberBounceArmed = true;
    this.goalReached = false;
    this.safeReturned = false;
    this.clinging = false;
    this.magneticPolarity = 1;
    this.magnetActionWasHeld = false;
    this.circuitNodeId = null;
    this.circuitTargetId = null;
    this.circuitNodesReached.clear();
    this.releaseRope();
    this.ropeWaitForActionRelease = false;
    this.ropeAnchorsUsed.clear();
    for (const gate of this.circuitGates) {
      gate.open = false;
      gate.collider.setEnabled(true);
    }
    for (const plate of this.giantPressurePlates) plate.pressed = false;
    for (const gate of this.giantGates) {
      gate.open = false;
      gate.collider.setEnabled(true);
    }
    for (const floor of this.crackedFloors) {
      floor.broken = false;
      floor.collider.setEnabled(true);
    }
    for (const filter of this.porousFilters) {
      filter.enteredFromLeft = null;
      filter.passed = false;
      filter.collider.setSensor(false);
    }
    for (const block of this.pushableBlocks) {
      block.docked = false;
      block.collider.setEnabled(true);
      block.body.setTranslation({ x: block.definition.x, y: block.definition.y }, true);
      block.body.setLinvel({ x: 0, y: 0 }, true);
    }
    for (const block of this.iceBlockRuntimes) {
      block.melted = false;
      block.collider.setEnabled(true);
    }
    for (const sensor of this.thermalSensorRuntimes) sensor.active = false;
    for (const gate of this.thermalGateRuntimes) gate.collider.setEnabled(true);
    for (const plate of this.splitPlates) plate.active = false;
    for (const gate of this.splitGates) {
      gate.open = false;
      gate.collider.setEnabled(true);
    }
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.eventQueue.free();
    this.world.free();
  }

  private updateMovingPlatforms(time: number): void {
    for (const { definition, body } of this.moving) {
      const cycle = (time / definition.motion.periodSeconds) * Math.PI * 2 + definition.motion.phase * Math.PI * 2;
      const offset = definition.motion.mode === 'advance'
        ? (definition.motion.direction ?? 1) * definition.motion.distance * Math.min(1, time / definition.motion.periodSeconds)
        : Math.sin(cycle) * definition.motion.distance;
      const next = {
        x: definition.x + (definition.motion.axis === 'x' ? offset : 0),
        y: definition.y + (definition.motion.axis === 'y' ? offset : 0),
      };
      const previous = body.translation();
      if (this.grounded) {
        const player = this.controlledBody();
        const foot = player.translation().y - this.colliderHalfHeight;
        const top = previous.y + definition.height / 2;
        const onTop = Math.abs(foot - top) < .17
          && Math.abs(player.translation().x - previous.x) < definition.width / 2 + playerHalfWidth(this.currentForm) - .035;
        if (onTop) {
          const position = player.translation();
          player.setTranslation({ x: position.x + next.x - previous.x, y: position.y + next.y - previous.y }, true);
        }
      }
      body.setNextKinematicTranslation(next);
    }
  }

  private updateTimedGates(time: number): void {
    for (const gate of this.gates) {
      const cycle = ((time + gate.definition.phase) % gate.definition.periodSeconds + gate.definition.periodSeconds) % gate.definition.periodSeconds;
      let shouldOpen = cycle < gate.definition.openSeconds;
      const p = this.playerBody.translation();
      const overlapping = Math.abs(p.x - gate.definition.x) < gate.definition.width / 2 + playerHalfWidth(this.currentForm) - .025
        && Math.abs(p.y - gate.definition.y) < gate.definition.height / 2 + this.colliderHalfHeight;
      // Hold an already open gate while occupied to avoid crushing the player.
      // An approaching player cannot unlock a closed gate.
      if (!shouldOpen && gate.open && overlapping) shouldOpen = true;
      if (shouldOpen !== gate.open) {
        gate.open = shouldOpen;
        gate.collider.setEnabled(!shouldOpen);
      }
    }
  }

  private updateMagneticObjects(time: number): void {
    for (const object of this.magneticObjects) {
      const { periodSeconds, activeSeconds, phase = 0 } = object.definition;
      if (periodSeconds === undefined) {
        object.active = true;
        continue;
      }
      const cycle = ((time + phase) % periodSeconds + periodSeconds) % periodSeconds;
      object.active = cycle < (activeSeconds ?? periodSeconds);
    }
  }

  private magneticForce(): { x: number; y: number } {
    const position = this.playerBody.translation();
    let forceX = 0;
    let forceY = 0;
    for (const object of this.magneticObjects) {
      if (!object.active) continue;
      const dx = position.x - object.definition.x;
      const dy = position.y - object.definition.y;
      const distance = Math.hypot(dx, dy);
      if (distance <= 0.001 || distance >= object.definition.range) continue;
      const likePoles = this.magneticPolarity === object.definition.polarity;
      const direction = likePoles ? 1 : -1;
      const magnitude = object.definition.strength * (1 - distance / object.definition.range);
      forceX += direction * (dx / distance) * magnitude;
      forceY += direction * (dy / distance) * magnitude;
    }
    const total = Math.hypot(forceX, forceY);
    if (total > 36) {
      forceX *= 36 / total;
      forceY *= 36 / total;
    }
    return { x: forceX, y: forceY };
  }

  private tryEnterCircuit(): void {
    const position = this.playerBody.translation();
    const terminal = (this.level.circuitNodes ?? []).find((node) => node.terminal === true
      && Math.hypot(position.x - node.x, position.y - node.y) <= Math.max(node.width, node.height) / 2 + PLAYER_RADIUS);
    if (!terminal) return;
    this.circuitNodeId = terminal.id;
    this.circuitNodesReached.add(terminal.id);
  }

  private advanceCircuit(input: SimulationInput, dt: number): boolean {
    if (this.currentForm !== 'spark') return false;
    const nodes = this.level.circuitNodes ?? [];
    if (this.circuitTargetId === null && this.circuitNodeId !== null) {
      const current = nodes.find((node) => node.id === this.circuitNodeId);
      if (!current) {
        this.leaveCircuit(1);
        return false;
      }
      if (current.exit === true || current.links.length === 0) {
        this.leaveCircuit(1);
        return false;
      }
      const next = this.chooseCircuitLink(current, nodes, input);
      if (!next) {
        this.leaveCircuit(0);
        return false;
      }
      this.circuitTargetId = next.id;
    }
    const target = nodes.find((node) => node.id === this.circuitTargetId);
    const current = nodes.find((node) => node.id === this.circuitNodeId);
    if (!target || !current) return false;
    this.playerBody.setGravityScale(0, true);
    const position = this.playerBody.translation();
    const dx = target.x - position.x;
    const dy = target.y - position.y;
    const distance = Math.hypot(dx, dy);
    const travel = 8.5 * dt;
    if (distance <= travel || distance < 0.001) {
      this.playerBody.setTranslation({ x: target.x, y: target.y }, true);
      this.playerBody.setLinvel({ x: 0, y: 0 }, true);
      this.circuitNodeId = target.id;
      this.circuitTargetId = null;
      this.circuitNodesReached.add(target.id);
      for (const gate of this.circuitGates) {
        if (gate.definition.nodeId !== target.id || gate.open) continue;
        gate.open = true;
        gate.collider.setEnabled(false);
      }
      if (target.exit === true || target.links.length === 0) this.leaveCircuit(dx / Math.max(distance, 0.001));
    } else {
      const step = travel / distance;
      this.playerBody.setTranslation({ x: position.x + dx * step, y: position.y + dy * step }, true);
      this.playerBody.setLinvel({ x: 0, y: 0 }, true);
    }
    return true;
  }

  private chooseCircuitLink(current: CircuitNode, nodes: CircuitNode[], input: SimulationInput): CircuitNode | undefined {
    const candidates = current.links.map((id) => nodes.find((node) => node.id === id)).filter((node): node is CircuitNode => node !== undefined);
    if (candidates.length === 0) return undefined;
    const axisX = Math.max(-1, Math.min(1, input.moveX));
    const axisY = Math.max(-1, Math.min(1, input.moveY ?? 0));
    if (Math.abs(axisX) + Math.abs(axisY) < 0.1) return candidates.find((node) => !this.circuitNodesReached.has(node.id)) ?? candidates[0];
    const length = Math.hypot(axisX, axisY);
    const dx = axisX / length;
    const dy = axisY / length;
    return candidates.reduce((best, node) => {
      const bestDx = best.x - current.x;
      const bestDy = best.y - current.y;
      const nextDx = node.x - current.x;
      const nextDy = node.y - current.y;
      const bestScore = (bestDx * dx + bestDy * dy) / Math.max(0.001, Math.hypot(bestDx, bestDy));
      const nextScore = (nextDx * dx + nextDy * dy) / Math.max(0.001, Math.hypot(nextDx, nextDy));
      return nextScore > bestScore ? node : best;
    }, candidates[0]!);
  }

  private leaveCircuit(direction: number): void {
    const position = this.playerBody.translation();
    this.circuitNodeId = null;
    this.circuitTargetId = null;
    this.playerBody.setTranslation(position, true);
    this.playerBody.setGravityScale(0.72, true);
    this.playerBody.setLinvel({ x: Math.max(-1, Math.min(1, direction)) * 2.6, y: 0 }, true);
  }

  private updateThermalSensors(): void {
    if (this.currentForm !== 'fire') return;
    const position = this.playerBody.translation();
    const halfWidth = playerHalfWidth(this.currentForm);
    for (const sensor of this.thermalSensorRuntimes) {
      if (sensor.active) continue;
      const overlaps = Math.abs(position.x - sensor.definition.x) < sensor.definition.width / 2 + halfWidth
        && Math.abs(position.y - sensor.definition.y) < sensor.definition.height / 2 + this.colliderHalfHeight;
      if (!overlaps) continue;
      sensor.active = true;
      for (const gate of this.thermalGateRuntimes) if (gate.definition.sensorId === sensor.definition.id) gate.collider.setEnabled(false);
    }
  }

  private updatePushableBlocks(axis: number, dt: number): void {
    if (this.currentForm !== 'giant' || Math.abs(axis) < 0.1) return;
    const direction = Math.sign(axis);
    const position = this.playerBody.translation();
    const playerHalfWidth = 0.68;
    const playerHalfHeight = 0.68;
    for (const block of this.pushableBlocks) {
      if (block.docked) continue;
      const blockPosition = block.body.translation();
      const verticalOverlap = Math.abs(position.y - blockPosition.y) <= playerHalfHeight + block.definition.height / 2;
      if (!verticalOverlap) continue;
      const gap = direction > 0
        ? blockPosition.x - block.definition.width / 2 - (position.x + playerHalfWidth)
        : position.x - playerHalfWidth - (blockPosition.x + block.definition.width / 2);
      if (gap > 0.2 || gap < -0.3) continue;
      const nextX = Math.max(block.definition.minX, Math.min(block.definition.maxX, blockPosition.x + direction * 2.2 * dt));
      if (nextX !== blockPosition.x) block.body.setNextKinematicTranslation({ x: nextX, y: blockPosition.y });
    }
  }

  private updateDockedBlocks(): void {
    for (const block of this.pushableBlocks) {
      if (!block.definition.dockAtMax || block.docked) continue;
      if (block.body.translation().x < block.definition.maxX - 0.025) continue;
      block.docked = true;
      block.collider.setEnabled(false);
    }
  }

  private updateElasticBounces(): void {
    const position = this.playerBody.translation();
    const halfWidth = playerHalfWidth(this.currentForm);
    const halfHeight = this.colliderHalfHeight;
    for (const platform of this.elasticPlatforms) {
      if (this.currentForm !== 'rubber') {
        platform.bounced = false;
        continue;
      }
      const overlaps = Math.abs(position.x - platform.definition.x) < platform.definition.width / 2 + halfWidth
        && Math.abs(position.y - platform.definition.y) < platform.definition.height / 2 + halfHeight;
      if (!overlaps) {
        platform.bounced = false;
        continue;
      }
      if (platform.bounced) continue;
      const velocity = this.playerBody.linvel();
      const direction = position.x <= platform.definition.x ? 1 : -1;
      this.playerBody.setLinvel({
        x: direction * Math.max(Math.abs(velocity.x), 6.4),
        y: Math.max(velocity.y, 7.8),
      }, true);
      platform.bounced = true;
    }
  }

  private updatePorousFilters(): void {
    const position = this.playerBody.translation();
    const halfWidth = playerHalfWidth(this.currentForm);
    const halfHeight = this.colliderHalfHeight;
    for (const filter of this.porousFilters) {
      if (this.currentForm !== 'gas' || filter.passed) {
        filter.enteredFromLeft = null;
        continue;
      }
      const left = filter.definition.x - filter.definition.width / 2;
      const right = filter.definition.x + filter.definition.width / 2;
      const overlaps = Math.abs(position.x - filter.definition.x) < filter.definition.width / 2 + halfWidth
        && Math.abs(position.y - filter.definition.y) < filter.definition.height / 2 + halfHeight;
      if (overlaps && filter.enteredFromLeft === null) filter.enteredFromLeft = position.x <= filter.definition.x;
      if (filter.enteredFromLeft === true && position.x > right + halfWidth) {
        filter.passed = true;
        filter.enteredFromLeft = null;
      } else if (filter.enteredFromLeft === false && position.x < left - halfWidth) {
        filter.passed = true;
        filter.enteredFromLeft = null;
      } else if (!overlaps && filter.enteredFromLeft === true && position.x < left - halfWidth) {
        filter.enteredFromLeft = null;
      } else if (!overlaps && filter.enteredFromLeft === false && position.x > right + halfWidth) {
        filter.enteredFromLeft = null;
      }
    }
  }

  private updateRopeAction(input: SimulationInput): void {
    if (this.currentForm !== 'rope') {
      this.releaseRope();
      this.ropeWaitForActionRelease = false;
      return;
    }
    if (this.ropeAnchorId !== null) {
      if (!input.ropeActionHeld) {
        this.releaseRope();
        this.ropeWaitForActionRelease = false;
      } else if (input.ropeActionPressed) {
        this.releaseRope();
        this.ropeWaitForActionRelease = true;
      }
      return;
    }
    if (!input.ropeActionHeld) {
      this.ropeWaitForActionRelease = false;
      return;
    }
    if (this.ropeWaitForActionRelease) return;
    const position = this.playerBody.translation();
    let selected: RopeAnchorRuntime | null = null;
    let selectedDistance = Infinity;
    for (const anchor of this.ropeAnchors) {
      const distance = Math.hypot(anchor.definition.x - position.x, anchor.definition.y - position.y);
      const reach = anchor.definition.reach ?? 7;
      if (distance > reach || distance >= selectedDistance || !this.hasRopeLineOfSight(anchor, distance)) continue;
      selected = anchor;
      selectedDistance = distance;
    }
    if (!selected) return;
    this.ropeAnchorId = selected.definition.id;
    this.ropeLength = Math.max(1.25, selectedDistance);
    this.ropeAnchorsUsed.add(selected.definition.id);
  }

  private hasRopeLineOfSight(anchor: RopeAnchorRuntime, distance: number): boolean {
    if (distance <= 0.05) return true;
    const position = this.playerBody.translation();
    const direction = {
      x: (anchor.definition.x - position.x) / distance,
      y: (anchor.definition.y - position.y) / distance,
    };
    const RAPIER = rapier();
    const ray = new RAPIER.Ray(position, direction);
    return this.world.castRay(ray, distance, true, undefined, undefined, undefined, this.playerBody) === null;
  }

  private updateRopeConstraint(): void {
    if (this.currentForm !== 'rope' || this.ropeAnchorId === null || this.ropeLength === null) return;
    const anchor = this.ropeAnchors.find(({ definition }) => definition.id === this.ropeAnchorId);
    if (!anchor) {
      this.releaseRope();
      this.ropeWaitForActionRelease = false;
      return;
    }
    const position = this.playerBody.translation();
    const dx = position.x - anchor.definition.x;
    const dy = position.y - anchor.definition.y;
    const distance = Math.hypot(dx, dy);
    if (distance <= this.ropeLength || distance < 0.001) return;
    const normal = { x: dx / distance, y: dy / distance };
    const constrained = {
      x: anchor.definition.x + normal.x * this.ropeLength,
      y: anchor.definition.y + normal.y * this.ropeLength,
    };
    const RAPIER = rapier();
    const obstructed = this.world.intersectionWithShape(
      constrained,
      0,
      playerShape(this.currentForm, RAPIER),
      undefined,
      undefined,
      undefined,
      this.playerBody,
      (collider) => !collider.isSensor(),
    );
    if (obstructed) return;
    this.playerBody.setTranslation(constrained, true);
    const velocity = this.playerBody.linvel();
    const radialSpeed = velocity.x * normal.x + velocity.y * normal.y;
    if (radialSpeed > 0) {
      this.playerBody.setLinvel({
        x: velocity.x - normal.x * radialSpeed,
        y: velocity.y - normal.y * radialSpeed,
      }, true);
    }
  }

  private releaseRope(): void {
    this.ropeAnchorId = null;
    this.ropeLength = null;
  }

  private updateGiantPressurePlates(): void {
    if (this.currentForm !== 'giant') return;
    const position = this.playerBody.translation();
    for (const plate of this.giantPressurePlates) {
      if (plate.pressed) continue;
      const overlaps = Math.abs(position.x - plate.definition.x) <= plate.definition.width / 2 + 0.68
        && Math.abs(position.y - plate.definition.y) <= plate.definition.height / 2 + 0.68;
      if (!overlaps) continue;
      plate.pressed = true;
      for (const gate of this.giantGates) {
        if (gate.definition.plateId !== plate.definition.id || gate.open) continue;
        gate.open = true;
        gate.collider.setEnabled(false);
      }
    }
  }

  private updateCrackedFloors(smashPressed: boolean): void {
    const position = this.playerBody.translation();
    for (const floor of this.crackedFloors) {
      if (floor.broken || this.currentForm !== floor.definition.requiredForm || !smashPressed) continue;
      const overlaps = Math.abs(position.x - floor.definition.x) < floor.definition.width / 2 + playerHalfWidth(this.currentForm) + .2
        && Math.abs(position.y - floor.definition.y) < floor.definition.height / 2 + this.colliderHalfHeight + .2;
      if (!overlaps) continue;
      floor.broken = true;
      floor.collider.setEnabled(false);
    }
  }

  private updateMeltableIceBlocks(): void {
    if (this.currentForm !== 'fire') return;
    const position = this.playerBody.translation();
    const halfWidth = playerHalfWidth(this.currentForm);
    for (const block of this.iceBlockRuntimes) {
      if (block.melted) continue;
      const overlaps = Math.abs(position.x - block.definition.x) < block.definition.width / 2 + halfWidth
        && Math.abs(position.y - block.definition.y) < block.definition.height / 2 + this.colliderHalfHeight;
      if (!overlaps) continue;
      block.melted = true;
      block.collider.setEnabled(false);
    }
  }

  private refreshGrounded(): void {
    const RAPIER = rapier();
    const body = this.controlledBody();
    const p = body.translation();
    const halfWidth = playerHalfWidth(this.currentForm);
    const footY = p.y - this.colliderHalfHeight + 0.025;
    let supported = false;
    for (const offset of [-halfWidth * .66, 0, halfWidth * .66]) {
      const ray = new RAPIER.Ray({ x: p.x + offset, y: footY }, { x: 0, y: -1 });
      const hit = this.world.castRay(ray, 0.11, true, undefined, undefined, undefined, body);
      if (hit) { supported = true; break; }
    }
    this.grounded = supported && body.linvel().y <= 0.35;
  }

  private clearSideContactBeforeLaunch(): void {
    const p = this.playerBody.translation();
    for (const platform of this.level.platforms) {
      const left = platform.x - platform.width / 2;
      const right = platform.x + platform.width / 2;
      const bottom = platform.y - platform.height / 2;
      const top = platform.y + platform.height / 2;
      if (p.y - PLAYER_RADIUS >= top || p.y + PLAYER_RADIUS <= bottom) continue;
      if (p.x < platform.x && p.x + PLAYER_RADIUS > left) {
        this.playerBody.setTranslation({ x: left - PLAYER_RADIUS - 0.025, y: p.y }, true);
      } else if (p.x > platform.x && p.x - PLAYER_RADIUS < right) {
        this.playerBody.setTranslation({ x: right + PLAYER_RADIUS + 0.025, y: p.y }, true);
      }
    }
  }

  private drainGoalEvents(): void {
    const playerHandles = new Set([this.playerCollider.handle, ...this.splitBodies.map(({ collider }) => collider.handle)]);
    this.eventQueue.drainCollisionEvents((handleA, handleB, started) => {
      if (!started) return;
      if ((playerHandles.has(handleA) && handleB === this.goalHandle)
        || (playerHandles.has(handleB) && handleA === this.goalHandle)) {
        const landedAtBalloonGoal = this.currentForm !== 'balloon'
          || this.playerBody.translation().y <= this.level.goal.y + 0.1;
        if (landedAtBalloonGoal) this.goalReached = true;
      }
    });
    if (this.currentForm === 'balloon' && !this.goalReached) {
      const p = this.playerBody.translation();
      const overlap = Math.abs(p.x - this.level.goal.x) <= this.level.goal.width / 2 + playerHalfWidth('balloon')
        && Math.abs(p.y - this.level.goal.y) <= this.level.goal.height / 2 + playerHalfHeight('balloon');
      if (overlap && p.y <= this.level.goal.y + 0.1) this.goalReached = true;
    }
  }

  private checkSafeReturn(): void {
    const bodies = this.currentForm === 'split' ? this.allSplitBodies() : [this.playerBody];
    if (bodies.every((body) => body.translation().y >= -5)) {
      this.safeReturned = false;
      return;
    }
    if (this.currentForm === 'split') {
      this.allSplitBodies().forEach((body, index) => {
        body.setTranslation({ x: this.level.spawn.x + index * 0.94, y: this.level.spawn.y }, true);
        body.setLinvel({ x: 0, y: 0 }, true);
      });
      this.splitFocusIndex = 0;
      for (const plate of this.splitPlates) plate.active = false;
      for (const gate of this.splitGates) {
        gate.open = false;
        gate.collider.setEnabled(true);
      }
    } else {
      this.playerBody.setTranslation(this.level.spawn, true);
      this.playerBody.setLinvel({ x: 0, y: 0 }, true);
    }
    this.springCharge = 0;
    this.jumpBufferSeconds = 0;
    this.grounded = false;
    this.safeReturned = true;
  }

  private updateHazards(dt: number): void {
    if (!this.level.damageEnabled || this.health <= 0) return;
    this.damageImmunityMs = Math.max(0, this.damageImmunityMs - dt * 1000);
    this.damageFlashMs = Math.max(0, this.damageFlashMs - dt * 1000);
    for (const [id, remaining] of this.hazardCooldowns) {
      const next = Math.max(0, remaining - dt * 1000);
      if (next === 0) this.hazardCooldowns.delete(id);
      else this.hazardCooldowns.set(id, next);
    }
    const position = this.controlledBody().translation();
    const halfWidth = playerHalfWidth(this.currentForm);
    for (const hazard of this.hazards) {
      const overlaps = Math.abs(position.x - hazard.x) < hazard.width / 2 + halfWidth
        && Math.abs(position.y - hazard.y) < hazard.height / 2 + this.colliderHalfHeight;
      if (!overlaps || this.hazardCooldowns.has(hazard.id) || this.damageImmunityMs > 0) continue;
      if (hazard.kind === 'impact' && this.currentForm === 'stone') continue;
      if (hazard.kind === 'water' && this.currentForm === 'liquid') continue;
      if (hazard.kind === 'water' && this.currentForm === 'ice' && (this.level.wetSurfaces ?? []).some((surface) => surface.freezeAsSensor === true
        && Math.abs(position.x - surface.x) < surface.width / 2 + halfWidth
        && Math.abs(position.y - surface.y) < surface.height / 2 + this.colliderHalfHeight)) continue;
      if (hazard.kind === 'heat' && this.currentForm === 'fire') continue;
      const damage = (hazard.kind === 'heat' && this.currentForm === 'ice' || hazard.kind === 'water' && this.currentForm === 'fire') ? hazard.damage * 2 : hazard.damage;
      this.health = Math.max(0, this.health - damage);
      this.damageFlashMs = 180;
      this.damageImmunityMs = 750;
      this.hazardCooldowns.set(hazard.id, hazard.intervalMs);
      break;
    }
  }
}
