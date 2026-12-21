import * as THREE from 'three';
import type { FormId } from '../levels/types';
import { playerHalfHeight, type PlayerSnapshot } from '../simulation/levelSimulation';
import { morphlingPortrait, springPortrait } from './art';

const formUrls = import.meta.glob('../art/forms/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const urls: Record<string, string> = { ...formUrls, normal: morphlingPortrait, spring: springPortrait };

type Card = THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>;
type Pose = { width: number; height: number; tilt: number; wave: number; shear: number; gait: number };
const heights: Record<FormId, number> = {
  normal: .81, spring: 1.03, mini: .49, sheet: .255, stone: 1.01, liquid: .52, balloon: 1.15,
  grip: .72, rubber: .79, ball: .80, ice: .88, fire: .86, glider: .68, magnet: .84,
  spark: .91, giant: 1.39, gas: .67, rope: .74, parachute: .82, split: .77,
};

function makeCard(): Card {
  return new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 24, 18), new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, fog: false, toneMapped: false, side: THREE.DoubleSide, alphaTest: .063,
  }));
}

function deform(card: Card, pose: Pose): void {
  const positions = card.geometry.getAttribute('position');
  const uv = card.geometry.getAttribute('uv');
  for (let i = 0; i < positions.count; i++) {
    const u = uv.getX(i), v = uv.getY(i);
    const legBand = 1 - THREE.MathUtils.smoothstep(v, .12, .44);
    const armBand = Math.max(0, 1 - Math.abs(v - .38) / .14);
    const leftFoot = Math.exp(-(((u - .27) / .15) ** 2));
    const rightFoot = Math.exp(-(((u - .73) / .15) ** 2));
    const leftArm = Math.exp(-(((u - .12) / .12) ** 2));
    const rightArm = Math.exp(-(((u - .88) / .12) ** 2));
    const legSwing = pose.gait;
    const footX = legBand * (leftFoot * Math.sin(legSwing) + rightFoot * Math.sin(legSwing + Math.PI)) * .13;
    const footY = legBand * (leftFoot * Math.max(0, Math.cos(legSwing)) + rightFoot * Math.max(0, Math.cos(legSwing + Math.PI))) * .085;
    const armSwing = armBand * (leftArm * Math.sin(legSwing + Math.PI) + rightArm * Math.sin(legSwing)) * .055;
    const lift = 0;
    positions.setXYZ(i, u - .5 + pose.shear * v * v + footX + armSwing, v - .5 + lift + footY, lift * .04);
  }
  positions.needsUpdate = true;
}

export class CreatureRig {
  readonly root = new THREE.Group();
  private readonly body = makeCard();
  private readonly incoming = makeCard();
  private readonly copies = [makeCard(), makeCard(), makeCard()];
  private readonly textures = new Map<FormId, THREE.Texture>();
  private readonly bursts: THREE.InstancedMesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
  private readonly transform = new THREE.Object3D();
  private readonly loader = new THREE.TextureLoader();
  private readonly requested = new Set<FormId>();
  private facing = 1;
  private elapsed = 0;
  private wake = 0;
  private previousForm: FormId = 'normal';
  private wasGrounded = false;
  private impact = 0;
  private roll = 0;
  private previousX = 0;
  private walkPhase = 0;

  constructor() {
    this.bursts = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5),
      new THREE.MeshBasicMaterial({ color: '#dcff9b', transparent: true, depthWrite: false }), 15);
    this.bursts.frustumCulled = false;
    this.bursts.renderOrder = 4;
    this.body.renderOrder = 3;
    this.incoming.renderOrder = 4;
    this.copies.forEach((copy) => { copy.renderOrder = 3; });
    this.root.add(this.body, this.incoming, this.bursts, ...this.copies);
    this.root.visible = false;
    this.load(['normal', 'spring']);
  }

  load(forms: readonly FormId[]): void {
    for (const form of forms) {
      const url = urls[form] ?? urls['../art/forms/' + form + '.webp'];
      if (!url || this.requested.has(form)) continue;
      this.requested.add(form);
      this.loader.load(url, (texture) => {
        texture.colorSpace = THREE.SRGBColorSpace;
        this.textures.set(form, texture);
      });
    }
  }

  reset(): void {
    this.root.visible = false;
    this.facing = 1;
    this.wake = 0;
    this.roll = 0;
    this.previousForm = 'normal';
    this.previousX = 0;
    this.walkPhase = 0;
    this.wasGrounded = false;
    this.impact = 0;
  }

  draw(snapshot: PlayerSnapshot, form: FormId, dt: number, target: FormId | null, progress: number, reduced: boolean): boolean {
    this.elapsed += dt;
    const texture = this.textures.get(form);
    this.root.visible = Boolean(texture) && !(form === 'liquid' && snapshot.liquidInsideTube);
    if (!texture) return false;
    if (Math.abs(snapshot.vx) > .3) this.facing = Math.sign(snapshot.vx);
    if (form !== this.previousForm) {
      this.wake = .19;
      this.roll = 0;
      this.previousForm = form;
    }
    if (!this.wasGrounded && snapshot.grounded) this.impact = 1;
    this.wasGrounded = snapshot.grounded;
    this.impact = Math.max(0, this.impact - dt * 5);
    this.wake = Math.max(0, this.wake - dt);
    this.roll += Math.abs(snapshot.x - this.previousX) < 1.5 ? (this.previousX - snapshot.x) / .4 : 0;
    if (!reduced && snapshot.grounded && Math.abs(snapshot.vx) > .38) this.walkPhase += Math.abs(snapshot.vx) * dt * 6.2;
    this.previousX = snapshot.x;
    // A short, clean pulse communicates a morph without leaving a smeared halo.
    const morph = target ? Math.sin(progress * Math.PI) * .24 : this.wake * .16;
    const targetTexture = target ? this.textures.get(target) : undefined;
    this.incoming.visible = Boolean(targetTexture && progress > .08);
    this.setCard(this.body, texture, snapshot, form, reduced, morph, targetTexture ? Math.max(.10, 1 - progress * .92) : 1);
    if (target && targetTexture) this.setCard(this.incoming, targetTexture, snapshot, target, reduced, morph, Math.min(1, progress * 1.22));
    const siblings = form === 'split' ? snapshot.splitBodies.filter((body) => !body.focused) : [];
    this.copies.forEach((card, index) => {
      const copy = siblings[index];
      card.visible = Boolean(copy);
      if (copy) this.setCard(card, texture, { ...snapshot, ...copy }, 'split', reduced, 0, .94);
    });
    this.drawParticles(snapshot, form, target ? progress : 1 - this.wake / .19, Boolean(target || this.wake), reduced);
    return true;
  }

  dispose(): void {
    for (const card of [this.body, this.incoming, ...this.copies]) {
      card.geometry.dispose();
      card.material.dispose();
    }
    for (const texture of this.textures.values()) texture.dispose();
    this.bursts.geometry.dispose();
    this.bursts.material.dispose();
    this.bursts.dispose();
  }

  private setCard(card: Card, texture: THREE.Texture, state: PlayerSnapshot, form: FormId, reduced: boolean, morph: number, opacity: number): void {
    const time = reduced ? 0 : this.elapsed;
    const air = !state.grounded;
    const velocity = THREE.MathUtils.clamp(state.vx / 8, -1, 1);
    const vertical = THREE.MathUtils.clamp(state.vy / 12, -1, 1);
    const image = texture.image as HTMLImageElement;
    const aspect = image.width / image.height;
    const pose: Pose = { height: heights[form], width: heights[form] * aspect, tilt: 0, wave: 0, shear: 0, gait: 0 };
    if (state.grounded && Math.abs(state.vx) > .38 && !reduced) {
      pose.gait = this.walkPhase;
    }
    if (form === 'sheet') {
      pose.width = 1.13;
      pose.wave = 0;
      pose.shear = -.07 * velocity;
    } else if (form === 'liquid') {
      pose.width = 1.05;
      pose.wave = 0;
      pose.shear = 0;
    } else if (form === 'mini') {
      pose.tilt = -velocity * .17;
      pose.wave = 0;
    } else if (form === 'spring') {
      pose.height *= 1 - .42 * state.springCharge / .85 + (air ? .15 * vertical : 0);
      pose.width *= 1 + .12 * state.springCharge;
      pose.wave = 0;
      pose.tilt = air ? -.17 * velocity : 0;
    } else if (form === 'ball') {
      pose.tilt = reduced ? 0 : this.roll;
      pose.wave = 0;
      pose.shear = 0;
    } else if (form === 'glider' || form === 'parachute') {
      pose.tilt = air ? -.19 * vertical - .08 * velocity : -.1 * velocity;
      pose.wave = 0;
    } else if (form === 'grip' || form === 'rubber' && state.clinging) {
      pose.tilt = state.clinging ? -.23 * this.facing : 0;
      pose.wave = 0;
      if (form === 'rubber' && state.clinging) pose.shear = 0;
    } else if (form === 'fire' || form === 'gas') {
      pose.shear = 0;
      pose.wave = 0;
    } else if (form === 'balloon') {
      pose.tilt = Math.sin(time * 4) * .115 - .14 * velocity;
      pose.wave = 0;
    } else if (form === 'magnet') {
      pose.tilt = state.magneticPolarity * .10 + .05 * Math.sin(time * 8);
      pose.wave = 0;
    } else if (form === 'stone' || form === 'giant' || form === 'ice') {
      pose.wave = 0;
      pose.tilt = form === 'stone' && state.stoneSmashMs > 0 ? .24 : form === 'giant' ? Math.sin(time * 9) * velocity * .07 : -.045 * velocity;
    } else if (form === 'rubber') {
      pose.height *= 1 - .24 * this.impact + .10 * Math.abs(vertical);
      pose.width *= 1 + .2 * this.impact;
      pose.wave = 0;
    }
    if (morph > 0) { pose.width *= 1 + morph * .08; pose.height *= 1 - morph * .045; }
    if (reduced) { pose.wave = 0; pose.tilt = 0; }
    pose.shear = 0;
    card.scale.set(this.facing * pose.width, pose.height, 1);
    card.position.set(state.x, state.y - playerHalfHeight(form) + pose.height / 2, 1.08);
    card.rotation.z = pose.tilt;
    card.material.opacity = opacity;
    card.material.color.set(state.damageFlashMs > 0 ? '#ffd2a1' : '#ffffff');
    if (card.material.map !== texture) { card.material.map = texture; card.material.needsUpdate = true; }
    deform(card, pose);
  }

  private drawParticles(state: PlayerSnapshot, form: FormId, amount: number, changing: boolean, reduced: boolean): void {
    const airborne = !state.grounded;
    const smashingStone = form === 'stone' && state.stoneSmashMs > 0;
    const trail = smashingStone || form === 'liquid' || form === 'fire' || form === 'gas' || form === 'spark'
      || (form === 'glider' && airborne) || (form === 'giant' && this.impact > 0.3);
    this.bursts.visible = !reduced && (changing || trail);
    if (!this.bursts.visible) return;
    this.bursts.material.opacity = changing ? .44 * (1 - amount * .72) : .48;
    this.bursts.material.color.set(smashingStone ? '#c6b9a3' : form === 'giant' ? '#e7d5a8' : form === 'liquid' ? '#9df4c8' : form === 'fire' ? '#ffba61' : '#dcff9b');
    for (let i = 0; i < this.bursts.count; i++) {
      const life = (this.elapsed * (form === 'spark' ? 4 : 2.1) + i / 15) % 1;
      const angle = i * 2.399 + this.elapsed * 5;
      const arc = changing ? .045 + amount * .045 : smashingStone ? .16 + (state.stoneSmashMs / 360) * .34 : .25 + amount * .43;
      const back = this.facing * life * (.4 + Math.abs(state.vx) * .10);
      const spread = smashingStone ? .36 : form === 'giant' ? this.impact * .34 : form === 'fire' ? .075 : .19;
      const height = form === 'fire' || form === 'gas' ? life * .65 : -life * .12;
      this.transform.position.set(
        state.x + (changing ? Math.cos(angle) * arc : smashingStone ? this.facing * .45 + Math.cos(angle) * spread : -back + Math.cos(angle) * spread),
        state.y + (changing ? Math.sin(angle) * arc : smashingStone ? Math.sin(angle) * spread : height + Math.sin(angle) * spread), 1.18,
      );
      this.transform.scale.setScalar(changing ? .006 + (1 - amount) * .005 : (form === 'fire' ? .014 : .033) * (1 - life) + .002);
      this.transform.updateMatrix();
      this.bursts.setMatrixAt(i, this.transform.matrix);
    }
    this.bursts.instanceMatrix.needsUpdate = true;
  }
}
