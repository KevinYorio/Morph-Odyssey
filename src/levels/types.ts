export type FormId = 'normal' | 'spring' | 'mini' | 'sheet' | 'stone' | 'liquid' | 'balloon' | 'grip' | 'rubber' | 'ball' | 'ice' | 'fire' | 'glider' | 'magnet' | 'spark' | 'giant' | 'gas' | 'rope' | 'parachute' | 'split';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Rect extends Vec2 {
  width: number;
  height: number;
}

export interface MovingPlatform extends Rect {
  id: string;
  motion: {
    axis: 'x' | 'y';
    distance: number;
    periodSeconds: number;
    phase: number;
    mode?: 'oscillate' | 'advance';
    direction?: -1 | 1;
  };
}

export interface Ramp extends Rect {
  id: string;
  direction: 'up-right' | 'down-right';
  material: 'root' | 'moss' | 'living';
}

export interface WetSurface extends Rect {
  id: string;
  freezeAsSensor?: boolean;
}

export interface IceBlock extends Rect {
  id: string;
}

export interface ThermalSensor extends Rect {
  id: string;
}

export interface ThermalGate extends Rect {
  id: string;
  sensorId: string;
}

export interface TimedGate extends Rect {
  id: string;
  periodSeconds: number;
  openSeconds: number;
  phase: number;
}

export interface SafeGap {
  startX: number;
  endX: number;
}

export interface Hazard extends Rect {
  id: string;
  kind: 'impact' | 'heat' | 'water' | 'corrosive';
  damage: number;
  intervalMs: number;
}

export interface AirCurrent extends Rect {
  id: string;
  forceX: number;
  forceY: number;
  preferredForm?: 'balloon' | 'glider' | 'gas';
}

export type MagneticPolarity = 1 | -1;

export interface MagneticObject extends Rect {
  id: string;
  polarity: MagneticPolarity;
  range: number;
  strength: number;
  periodSeconds?: number;
  activeSeconds?: number;
  phase?: number;
}

export interface CircuitNode extends Rect {
  id: string;
  links: string[];
  terminal?: boolean;
  exit?: boolean;
}

export interface CircuitGate extends Rect {
  id: string;
  nodeId: string;
}

export interface PushableBlock extends Rect {
  id: string;
  minX: number;
  maxX: number;
  dockAtMax?: boolean;
}

export interface GiantPressurePlate extends Rect {
  id: string;
  gateIds: string[];
}

export interface GiantGate extends Rect {
  id: string;
  plateId: string;
}

export interface CrackedFloor extends Rect {
  id: string;
  requiredForm: 'stone' | 'giant';
}

export interface PorousFilter extends Rect {
  id: string;
}

export interface RopeAnchor extends Rect {
  id: string;
  reach?: number;
}

export interface GravityZone extends Rect {
  id: string;
  gravityScale: number;
  preferredForm?: FormId;
}

export interface SplitMergeZone extends Rect {
  id: string;
}

export interface SplitPressurePlate extends Rect {
  id: string;
}

export interface SplitGate extends Rect {
  id: string;
  plateIds: string[];
  latchWhenOpen?: boolean;
}

export interface RankThresholds {
  'S+': number;
  S: number;
  A: number;
  B: number;
  C: number;
}

export interface EnvironmentalFront {
  startX: number;
  speed: number;
}

export interface LevelDefinition {
  schemaVersion: 1;
  id: string;
  worldId: string;
  worldName: string;
  name: string;
  stage: 'learn' | 'mastery' | 'finale';
  biome: 'bio-forest' | 'spore-cavern' | 'crystal-cave' | 'stone-ruins' | 'emerald-marsh' | 'wind-highlands' | 'vertical-jungle' | 'neon-city' | 'sand-dunes' | 'glacier' | 'volcano' | 'storm' | 'magnetic-zone' | 'neon-lab' | 'organic-interior' | 'porous-cave' | 'abyssal-cavern' | 'fractured-void' | 'split-realm';
  unlocksForm: FormId | null;
  allowedForms: FormId[];
  spawn: Vec2;
  goal: Rect;
  worldWidth: number;
  timeLimitMs: number;
  rankThresholdsMs: RankThresholds;
  damageEnabled: boolean;
  environmentalFront?: EnvironmentalFront;
  platforms: Array<Rect & { id: string; material: 'root' | 'moss' | 'living'; passage?: 'low-ceiling' | 'flat-slot' | 'mini-slot' | 'liquid-tube' | 'natural-jump'; grippable?: boolean; elastic?: boolean; rubberLaunch?: boolean }>;
  ramps?: Ramp[];
  wetSurfaces?: WetSurface[];
  iceBlocks?: IceBlock[];
  thermalSensors?: ThermalSensor[];
  thermalGates?: ThermalGate[];
  gaps: SafeGap[];
  movingPlatforms: MovingPlatform[];
  timedGates: TimedGate[];
  hazards?: Hazard[];
  currents?: AirCurrent[];
  magneticObjects?: MagneticObject[];
  circuitNodes?: CircuitNode[];
  circuitGates?: CircuitGate[];
  pushableBlocks?: PushableBlock[];
  giantPressurePlates?: GiantPressurePlate[];
  giantGates?: GiantGate[];
  crackedFloors?: CrackedFloor[];
  porousFilters?: PorousFilter[];
  ropeAnchors?: RopeAnchor[];
  gravityZones?: GravityZone[];
  splitCount?: 2 | 3 | 4;
  splitMergeZones?: SplitMergeZone[];
  splitPressurePlates?: SplitPressurePlate[];
  splitGates?: SplitGate[];
  tutorial: string;
  intendedRoute: string[];
  seed: number;
}

