import * as THREE from 'three';
import { getWorldScale, simToWorldX, simToWorldY } from './models3d';

export type SpecialVfxKind =
  | 'railgun_telegraph'
  | 'railgun_beam'
  | 'magma_pillar'
  | 'mirage_clone'
  | 'laser_charge'
  | 'laser_beam'
  | 'ice_prison'
  | 'acid_flask'
  | 'acid_geyser'
  | 'vortex'
  | 'meteor'
  | 'blade_dome'
  | 'sky_spear'
  | 'tectonic_wall'
  | 'chakram'
  | 'ember_ring'
  | 'sonic_wave'
  | 'shield_ram'
  | 'star_shaft'
  | 'fire_cone'
  | 'chain_harpoon'
  | 'solar_halo'
  | 'sand_pillar'
  | 'cannon_ball'
  | 'bat_blade'
  | 'lightning_bolt'
  | 'toxin_spike';

export interface SpecialVfxSnapshot {
  kind: SpecialVfxKind;
  x: number;
  y: number;
  targetX?: number;
  targetY?: number;
  facing?: number;
  scale?: number;
  angle?: number;
  life: number;
  maxLife: number;
  color?: string;
  secondaryColor?: string;
}

interface PoolSlot {
  group: THREE.Group;
  primaryMat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
  secondaryMat: THREE.MeshBasicMaterial | THREE.MeshStandardMaterial;
  extra?: THREE.Object3D[];
}

const POOL_SIZE: Record<SpecialVfxKind, number> = {
  railgun_telegraph: 4,
  railgun_beam: 4,
  magma_pillar: 10,
  mirage_clone: 6,
  laser_charge: 4,
  laser_beam: 4,
  ice_prison: 4,
  acid_flask: 4,
  acid_geyser: 8,
  vortex: 4,
  meteor: 10,
  blade_dome: 4,
  sky_spear: 12,
  tectonic_wall: 4,
  chakram: 6,
  ember_ring: 4,
  sonic_wave: 6,
  shield_ram: 4,
  star_shaft: 8,
  fire_cone: 4,
  chain_harpoon: 4,
  solar_halo: 4,
  sand_pillar: 6,
  cannon_ball: 8,
  bat_blade: 10,
  lightning_bolt: 8,
  toxin_spike: 10
};

export class SpecialVfxPool3D {
  private root: THREE.Group;
  private pools = new Map<SpecialVfxKind, PoolSlot[]>();
  private disposables: Array<THREE.BufferGeometry | THREE.Material> = [];

  constructor(scene: THREE.Scene) {
    this.root = new THREE.Group();
    this.root.frustumCulled = false;
    scene.add(this.root);

    this.buildRailgunTelegraphs();
    this.buildRailgunBeams();
    this.buildMagmaPillars();
    this.buildMirageClones();
    this.buildLaserCharges();
    this.buildLaserBeams();
    this.buildIcePrisons();
    this.buildAcidFlasks();
    this.buildAcidGeysers();
    this.buildVortices();
    this.buildMeteors();
    this.buildBladeDomes();
    this.buildSkySpears();
    this.buildTectonicWalls();
    this.buildChakrams();
    this.buildEmberRings();
    this.buildSonicWaves();
    this.buildShieldRams();
    this.buildStarShafts();
    this.buildFireCones();
    this.buildChainHarpoons();
    this.buildSolarHalos();
    this.buildSandPillars();
    this.buildCannonBalls();
    this.buildBatBlades();
    this.buildLightningBolts();
    this.buildToxinSpikes();

    this.root.traverse((o) => {
      o.frustumCulled = false;
    });
  }

  private addSlot(kind: SpecialVfxKind, slot: PoolSlot): void {
    slot.group.visible = false;
    this.root.add(slot.group);
    let arr = this.pools.get(kind);
    if (!arr) {
      arr = [];
      this.pools.set(kind, arr);
    }
    arr.push(slot);
  }

  private track<T extends THREE.BufferGeometry | THREE.Material>(item: T): T {
    this.disposables.push(item);
    return item;
  }

  private buildRailgunTelegraphs(): void {
    const ringGeo = this.track(new THREE.TorusGeometry(0.95, 0.06, 8, 32));
    const discGeo = this.track(new THREE.CircleGeometry(0.92, 24));
    for (let i = 0; i < POOL_SIZE.railgun_telegraph; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshBasicMaterial({
        color: 0x38bdf8, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xe0f2fe, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      }));
      const ring = new THREE.Mesh(ringGeo, pMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = 0.08;
      const inner = new THREE.Mesh(ringGeo, sMat);
      inner.rotation.x = Math.PI * 0.5;
      inner.scale.setScalar(0.55);
      inner.position.y = 0.1;
      const disc = new THREE.Mesh(discGeo, sMat);
      disc.rotation.x = -Math.PI * 0.5;
      disc.position.y = 0.05;
      g.add(ring, inner, disc);
      this.addSlot('railgun_telegraph', { group: g, primaryMat: pMat, secondaryMat: sMat, extra: [ring, inner] });
    }
  }

  private buildRailgunBeams(): void {
    const outerGeo = this.track(new THREE.CylinderGeometry(0.46, 0.58, 16, 18, 1, true));
    const coreGeo = this.track(new THREE.CylinderGeometry(0.15, 0.21, 16, 14, 1, true));
    const arcGeo = this.track(new THREE.TorusGeometry(0.88, 0.055, 6, 24));
    for (let i = 0; i < POOL_SIZE.railgun_beam; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshBasicMaterial({
        color: 0x0284c7, transparent: true, opacity: 0.52, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xe0f2fe, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      }));
      const outer = new THREE.Mesh(outerGeo, pMat);
      outer.position.y = 8;
      const core = new THREE.Mesh(coreGeo, sMat);
      core.position.y = 8;
      const r1 = new THREE.Mesh(arcGeo, sMat);
      r1.rotation.x = Math.PI * 0.5;
      r1.position.y = 0.25;
      const r2 = new THREE.Mesh(arcGeo, pMat);
      r2.rotation.set(Math.PI * 0.42, 0.35, 0);
      r2.position.y = 2.4;
      const r3 = new THREE.Mesh(arcGeo, pMat);
      r3.rotation.set(Math.PI * 0.58, -0.35, 0);
      r3.position.y = 4.9;
      g.add(outer, core, r1, r2, r3);
      this.addSlot('railgun_beam', { group: g, primaryMat: pMat, secondaryMat: sMat, extra: [r1, r2, r3] });
    }
  }

  private buildMagmaPillars(): void {
    const rockGeo = this.track(new THREE.CylinderGeometry(0.24, 0.66, 2.7, 7));
    const coreGeo = this.track(new THREE.CylinderGeometry(0.32, 0.72, 2.5, 7, 1, true));
    for (let i = 0; i < POOL_SIZE.magma_pillar; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshStandardMaterial({
        color: 0x1c1917, emissive: 0xea580c, emissiveIntensity: 0.85, roughness: 0.86, metalness: 0.18
      }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xf97316, transparent: true, opacity: 0.38, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      }));
      const rock = new THREE.Mesh(rockGeo, pMat);
      rock.position.y = 1.35;
      const glow = new THREE.Mesh(coreGeo, sMat);
      glow.position.y = 1.28;
      g.add(rock, glow);
      this.addSlot('magma_pillar', { group: g, primaryMat: pMat, secondaryMat: sMat, extra: [rock, glow] });
    }
  }

  private buildMirageClones(): void {
    const bodyGeo = this.track(new THREE.CapsuleGeometry(0.28, 1.25, 5, 10));
    const headGeo = this.track(new THREE.SphereGeometry(0.22, 10, 8));
    const bladeGeo = this.track(new THREE.BoxGeometry(2.6, 0.14, 0.05));
    for (let i = 0; i < POOL_SIZE.mirage_clone; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xe11d48, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xfda4af, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const body = new THREE.Mesh(bodyGeo, pMat);
      body.position.y = 1.02;
      const head = new THREE.Mesh(headGeo, pMat);
      head.position.y = 1.98;
      const bladeA = new THREE.Mesh(bladeGeo, sMat);
      bladeA.position.set(0.35, 1.25, 0.12);
      bladeA.rotation.z = 0.68;
      const bladeB = new THREE.Mesh(bladeGeo, sMat);
      bladeB.position.set(0.35, 1.25, 0.12);
      bladeB.rotation.z = -0.68;
      g.add(body, head, bladeA, bladeB);
      this.addSlot('mirage_clone', { group: g, primaryMat: pMat, secondaryMat: sMat, extra: [bladeA, bladeB] });
    }
  }

  private buildLaserCharges(): void {
    const orbGeo = this.track(new THREE.SphereGeometry(0.65, 16, 12));
    const ringGeo = this.track(new THREE.TorusGeometry(0.95, 0.06, 8, 24));
    for (let i = 0; i < POOL_SIZE.laser_charge; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xfde047, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const orb = new THREE.Mesh(orbGeo, sMat);
      const r1 = new THREE.Mesh(ringGeo, pMat);
      const r2 = new THREE.Mesh(ringGeo, pMat);
      r2.rotation.y = Math.PI * 0.5;
      g.add(orb, r1, r2);
      this.addSlot('laser_charge', { group: g, primaryMat: pMat, secondaryMat: sMat, extra: [r1, r2] });
    }
  }

  private buildLaserBeams(): void {
    const outerGeo = this.track(new THREE.CylinderGeometry(0.32, 0.42, 18, 16, 1, true));
    outerGeo.rotateZ(Math.PI * 0.5);
    const coreGeo = this.track(new THREE.CylinderGeometry(0.11, 0.15, 18, 12, 1, true));
    coreGeo.rotateZ(Math.PI * 0.5);
    const ringGeo = this.track(new THREE.TorusGeometry(0.68, 0.065, 8, 24));
    ringGeo.rotateY(Math.PI * 0.5);
    for (let i = 0; i < POOL_SIZE.laser_beam; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xf59e0b, transparent: true, opacity: 0.48, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xfef9c3, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      }));
      const outer = new THREE.Mesh(outerGeo, pMat);
      outer.position.x = 9;
      const core = new THREE.Mesh(coreGeo, sMat);
      core.position.x = 9;
      const mRing = new THREE.Mesh(ringGeo, sMat);
      mRing.position.x = 0.25;
      const mRing2 = new THREE.Mesh(ringGeo, pMat);
      mRing2.position.x = 3.2;
      g.add(outer, core, mRing, mRing2);
      this.addSlot('laser_beam', { group: g, primaryMat: pMat, secondaryMat: sMat, extra: [mRing, mRing2] });
    }
  }

  private buildIcePrisons(): void {
    const spikeGeo = this.track(new THREE.ConeGeometry(0.36, 3.2, 5));
    const ringGeo = this.track(new THREE.RingGeometry(0.4, 1.85, 18));
    for (let i = 0; i < POOL_SIZE.ice_prison; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshStandardMaterial({
        color: 0x7dd3fc, emissive: 0x0ea5e9, emissiveIntensity: 0.9, roughness: 0.14, metalness: 0.35, transparent: true, opacity: 0.88
      }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xe0f2fe, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      }));
      const floor = new THREE.Mesh(ringGeo, sMat);
      floor.rotation.x = -Math.PI * 0.5;
      floor.position.y = 0.06;
      g.add(floor);
      const spikes: THREE.Object3D[] = [];
      for (let s = 0; s < 5; s++) {
        const ang = (s / 5) * Math.PI * 2;
        const sp = new THREE.Mesh(spikeGeo, pMat);
        sp.position.set(Math.cos(ang) * 1.15, 1.15, Math.sin(ang) * 0.95);
        sp.rotation.z = Math.cos(ang) * 0.36;
        sp.rotation.x = -Math.sin(ang) * 0.36;
        g.add(sp);
        spikes.push(sp);
      }
      const center = new THREE.Mesh(spikeGeo, pMat);
      center.scale.set(1.3, 1.25, 1.3);
      center.position.y = 1.6;
      g.add(center);
      spikes.push(center);
      this.addSlot('ice_prison', { group: g, primaryMat: pMat, secondaryMat: sMat, extra: spikes });
    }
  }

  private buildAcidFlasks(): void {
    const bodyGeo = this.track(new THREE.SphereGeometry(0.38, 12, 10));
    const neckGeo = this.track(new THREE.CylinderGeometry(0.12, 0.18, 0.32, 8));
    for (let i = 0; i < POOL_SIZE.acid_flask; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshBasicMaterial({ color: 0xa3e635 }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0x65a30d, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const orb = new THREE.Mesh(bodyGeo, pMat);
      const halo = new THREE.Mesh(bodyGeo, sMat);
      halo.scale.setScalar(1.42);
      const neck = new THREE.Mesh(neckGeo, sMat);
      neck.position.y = 0.42;
      g.add(orb, halo, neck);
      this.addSlot('acid_flask', { group: g, primaryMat: pMat, secondaryMat: sMat });
    }
  }

  private buildAcidGeysers(): void {
    const colGeo = this.track(new THREE.CylinderGeometry(0.75, 1.15, 4.2, 14, 1, true));
    const poolGeo = this.track(new THREE.CircleGeometry(1.75, 22));
    for (let i = 0; i < POOL_SIZE.acid_geyser; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshBasicMaterial({
        color: 0x84cc16, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xd9f99d, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      }));
      const pool = new THREE.Mesh(poolGeo, pMat);
      pool.rotation.x = -Math.PI * 0.5;
      pool.position.y = 0.06;
      const col = new THREE.Mesh(colGeo, sMat);
      col.position.y = 2.0;
      g.add(pool, col);
      this.addSlot('acid_geyser', { group: g, primaryMat: pMat, secondaryMat: sMat, extra: [col, pool] });
    }
  }

  private buildVortices(): void {
    const coreGeo = this.track(new THREE.SphereGeometry(0.68, 18, 14));
    const ringGeo = this.track(new THREE.TorusGeometry(1.45, 0.09, 10, 32));
    const outerGeo = this.track(new THREE.TorusGeometry(2.1, 0.055, 8, 36));
    for (let i = 0; i < POOL_SIZE.vortex; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshBasicMaterial({ color: 0x09040f }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xc084fc, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const core = new THREE.Mesh(coreGeo, pMat);
      const r1 = new THREE.Mesh(ringGeo, sMat);
      const r2 = new THREE.Mesh(outerGeo, sMat);
      r2.rotation.set(0.65, 0.4, 0);
      g.add(core, r1, r2);
      this.addSlot('vortex', { group: g, primaryMat: pMat, secondaryMat: sMat, extra: [r1, r2] });
    }
  }

  private buildMeteors(): void {
    const rockGeo = this.track(new THREE.DodecahedronGeometry(0.66, 0));
    const tailGeo = this.track(new THREE.ConeGeometry(0.65, 2.8, 10, 1, true));
    for (let i = 0; i < POOL_SIZE.meteor; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshStandardMaterial({
        color: 0x2a120a, emissive: 0xea580c, emissiveIntensity: 1.6, roughness: 0.78, metalness: 0.2
      }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xfde047, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      }));
      const rock = new THREE.Mesh(rockGeo, pMat);
      const tail = new THREE.Mesh(tailGeo, sMat);
      tail.position.y = 1.65;
      g.add(rock, tail);
      this.addSlot('meteor', { group: g, primaryMat: pMat, secondaryMat: sMat, extra: [rock, tail] });
    }
  }

  private buildBladeDomes(): void {
    const domeGeo = this.track(new THREE.SphereGeometry(2.25, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5));
    const ringGeo = this.track(new THREE.TorusGeometry(2.15, 0.065, 8, 36));
    for (let i = 0; i < POOL_SIZE.blade_dome; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshBasicMaterial({
        color: 0x991b1b, transparent: true, opacity: 0.36, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xf59e0b, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const dome = new THREE.Mesh(domeGeo, pMat);
      const r1 = new THREE.Mesh(ringGeo, sMat);
      r1.rotation.set(0.28, 0, 0.28);
      r1.position.y = 1.48;
      const r2 = new THREE.Mesh(ringGeo, sMat);
      r2.rotation.set(-0.28, 0.5, -0.28);
      r2.position.y = 1.48;
      g.add(dome, r1, r2);
      this.addSlot('blade_dome', { group: g, primaryMat: pMat, secondaryMat: sMat, extra: [r1, r2] });
    }
  }

  private buildSkySpears(): void {
    const shaftGeo = this.track(new THREE.CylinderGeometry(0.06, 0.06, 2.2, 8));
    shaftGeo.rotateZ(Math.PI * 0.5);
    const tipGeo = this.track(new THREE.ConeGeometry(0.18, 0.72, 6));
    tipGeo.rotateZ(-Math.PI * 0.5);
    const haloGeo = this.track(new THREE.TorusGeometry(0.28, 0.035, 6, 16));
    haloGeo.rotateY(Math.PI * 0.5);
    for (let i = 0; i < POOL_SIZE.sky_spear; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xfef9c3, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const shaft = new THREE.Mesh(shaftGeo, pMat);
      const tip = new THREE.Mesh(tipGeo, sMat);
      tip.position.x = 1.35;
      const halo = new THREE.Mesh(haloGeo, sMat);
      halo.position.x = -0.35;
      g.add(shaft, tip, halo);
      this.addSlot('sky_spear', { group: g, primaryMat: pMat, secondaryMat: sMat });
    }
  }

  private buildTectonicWalls(): void {
    const slabGeo = this.track(new THREE.BoxGeometry(1.15, 3.6, 2.2));
    const veinGeo = this.track(new THREE.BoxGeometry(1.2, 0.14, 2.26));
    for (let i = 0; i < POOL_SIZE.tectonic_wall; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshStandardMaterial({
        color: 0x27272a, roughness: 0.78, metalness: 0.45
      }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0x38bdf8, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const slab = new THREE.Mesh(slabGeo, pMat);
      slab.position.y = 1.8;
      const v1 = new THREE.Mesh(veinGeo, sMat);
      v1.position.y = 1.25;
      v1.rotation.z = 0.25;
      const v2 = new THREE.Mesh(veinGeo, sMat);
      v2.position.y = 2.4;
      v2.rotation.z = -0.18;
      g.add(slab, v1, v2);
      this.addSlot('tectonic_wall', { group: g, primaryMat: pMat, secondaryMat: sMat });
    }
  }

  private buildChakrams(): void {
    const rimGeo = this.track(new THREE.TorusGeometry(0.86, 0.085, 8, 28));
    const innerGeo = this.track(new THREE.TorusGeometry(0.56, 0.04, 6, 22));
    const bladeGeo = this.track(new THREE.BoxGeometry(2.1, 0.08, 0.04));
    for (let i = 0; i < POOL_SIZE.chakram; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xf43f5e, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xf9a8d4, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const rim = new THREE.Mesh(rimGeo, pMat);
      rim.rotation.x = Math.PI * 0.5;
      const inner = new THREE.Mesh(innerGeo, sMat);
      inner.rotation.x = Math.PI * 0.5;
      const b1 = new THREE.Mesh(bladeGeo, sMat);
      const b2 = new THREE.Mesh(bladeGeo, sMat);
      b2.rotation.y = Math.PI * 0.5;
      g.add(rim, inner, b1, b2);
      this.addSlot('chakram', { group: g, primaryMat: pMat, secondaryMat: sMat });
    }
  }

  private buildEmberRings(): void {
    const outerGeo = this.track(new THREE.TorusGeometry(1.45, 0.14, 8, 28));
    const innerGeo = this.track(new THREE.TorusGeometry(0.95, 0.08, 6, 20));
    const tongueGeo = this.track(new THREE.ConeGeometry(0.24, 0.95, 5));
    for (let i = 0; i < POOL_SIZE.ember_ring; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xf97316, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xfde047, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const outer = new THREE.Mesh(outerGeo, pMat);
      outer.rotation.x = Math.PI * 0.5;
      const inner = new THREE.Mesh(innerGeo, sMat);
      inner.rotation.x = Math.PI * 0.5;
      const ring = new THREE.Group();
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2;
        const t = new THREE.Mesh(tongueGeo, k % 2 === 0 ? pMat : sMat);
        t.position.set(Math.cos(ang) * 1.4, 0.42, Math.sin(ang) * 1.4);
        t.rotation.z = Math.cos(ang) * -0.22;
        ring.add(t);
      }
      g.add(outer, inner, ring);
      this.addSlot('ember_ring', { group: g, primaryMat: pMat, secondaryMat: sMat, extra: [ring] });
    }
  }

  private buildSonicWaves(): void {
    const arcGeo = this.track(new THREE.TorusGeometry(0.95, 0.09, 8, 24, Math.PI * 1.15));
    const coreGeo = this.track(new THREE.TorusGeometry(0.62, 0.055, 6, 18, Math.PI * 1.15));
    for (let i = 0; i < POOL_SIZE.sonic_wave; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshBasicMaterial({
        color: 0x22d3ee, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xecfeff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const a1 = new THREE.Mesh(arcGeo, pMat);
      a1.rotation.z = -Math.PI * 0.57;
      const a2 = new THREE.Mesh(coreGeo, sMat);
      a2.rotation.z = -Math.PI * 0.57;
      g.add(a1, a2);
      this.addSlot('sonic_wave', { group: g, primaryMat: pMat, secondaryMat: sMat });
    }
  }

  private buildShieldRams(): void {
    const plateGeo = this.track(new THREE.CylinderGeometry(1.15, 1.15, 2.2, 8, 1, true, -Math.PI * 0.34, Math.PI * 0.68));
    const edgeGeo = this.track(new THREE.TorusGeometry(1.18, 0.06, 6, 18, Math.PI * 0.72));
    for (let i = 0; i < POOL_SIZE.shield_ram; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshBasicMaterial({
        color: 0x3b82f6, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xfef08a, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const wall = new THREE.Mesh(plateGeo, pMat);
      wall.rotation.y = Math.PI * 0.5;
      wall.position.y = 1.1;
      const eTop = new THREE.Mesh(edgeGeo, sMat);
      eTop.rotation.x = Math.PI * 0.5;
      eTop.rotation.z = -Math.PI * 0.36;
      eTop.position.y = 2.1;
      const eBot = new THREE.Mesh(edgeGeo, sMat);
      eBot.rotation.x = Math.PI * 0.5;
      eBot.rotation.z = -Math.PI * 0.36;
      eBot.position.y = 0.25;
      g.add(wall, eTop, eBot);
      this.addSlot('shield_ram', { group: g, primaryMat: pMat, secondaryMat: sMat });
    }
  }

  private buildStarShafts(): void {
    const beamGeo = this.track(new THREE.CylinderGeometry(0.28, 0.52, 10.5, 10));
    const coreGeo = this.track(new THREE.OctahedronGeometry(0.42, 0));
    const ringGeo = this.track(new THREE.TorusGeometry(0.75, 0.055, 6, 20));
    for (let i = 0; i < POOL_SIZE.star_shaft; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xe879f9, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xfdf4ff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const beam = new THREE.Mesh(beamGeo, pMat);
      beam.position.y = 5.25;
      const star = new THREE.Mesh(coreGeo, sMat);
      star.position.y = 0.55;
      const ring = new THREE.Mesh(ringGeo, sMat);
      ring.rotation.x = Math.PI * 0.5;
      ring.position.y = 0.08;
      g.add(beam, star, ring);
      this.addSlot('star_shaft', { group: g, primaryMat: pMat, secondaryMat: sMat, extra: [star] });
    }
  }

  private buildFireCones(): void {
    const outerGeo = this.track(new THREE.ConeGeometry(1.55, 5.4, 12, 1, true));
    outerGeo.translate(0, -2.7, 0);
    outerGeo.rotateZ(Math.PI * 0.5);
    const innerGeo = this.track(new THREE.ConeGeometry(0.82, 4.8, 10));
    innerGeo.translate(0, -2.4, 0);
    innerGeo.rotateZ(Math.PI * 0.5);
    for (let i = 0; i < POOL_SIZE.fire_cone; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xef4444, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xfef08a, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const outer = new THREE.Mesh(outerGeo, pMat);
      const inner = new THREE.Mesh(innerGeo, sMat);
      g.add(outer, inner);
      this.addSlot('fire_cone', { group: g, primaryMat: pMat, secondaryMat: sMat, extra: [outer] });
    }
  }

  private buildChainHarpoons(): void {
    const chainGeo = this.track(new THREE.BoxGeometry(1, 0.09, 0.09));
    chainGeo.translate(0.5, 0, 0);
    const headGeo = this.track(new THREE.ConeGeometry(0.24, 0.72, 4));
    headGeo.rotateZ(-Math.PI * 0.5);
    const barbGeo = this.track(new THREE.BoxGeometry(0.32, 0.42, 0.08));
    for (let i = 0; i < POOL_SIZE.chain_harpoon; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshBasicMaterial({
        color: 0x94a3b8, transparent: true, opacity: 0.95
      }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xa855f7, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const chain = new THREE.Mesh(chainGeo, pMat);
      const head = new THREE.Mesh(headGeo, sMat);
      head.position.set(1.0, 0, 0);
      const barb = new THREE.Mesh(barbGeo, pMat);
      barb.position.set(0.76, 0, 0);
      barb.rotation.z = 0.78;
      g.add(chain, head, barb);
      this.addSlot('chain_harpoon', { group: g, primaryMat: pMat, secondaryMat: sMat, extra: [chain, head, barb] });
    }
  }

  private buildSolarHalos(): void {
    const ringGeo = this.track(new THREE.TorusGeometry(1.1, 0.09, 8, 28));
    const innerGeo = this.track(new THREE.TorusGeometry(0.68, 0.045, 6, 20));
    const rayGeo = this.track(new THREE.BoxGeometry(0.08, 2.75, 0.06));
    const coreGeo = this.track(new THREE.SphereGeometry(0.36, 12, 10));
    for (let i = 0; i < POOL_SIZE.solar_halo; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xf59e0b, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xfef9c3, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const spinner = new THREE.Group();
      const r1 = new THREE.Mesh(ringGeo, pMat);
      const r2 = new THREE.Mesh(innerGeo, sMat);
      for (let k = 0; k < 4; k++) {
        const ray = new THREE.Mesh(rayGeo, sMat);
        ray.rotation.z = (k / 4) * Math.PI;
        spinner.add(ray);
      }
      spinner.add(r1, r2);
      const core = new THREE.Mesh(coreGeo, sMat);
      g.add(spinner, core);
      this.addSlot('solar_halo', { group: g, primaryMat: pMat, secondaryMat: sMat, extra: [spinner] });
    }
  }

  private buildSandPillars(): void {
    const coneGeo = this.track(new THREE.CylinderGeometry(1.12, 0.34, 4.1, 10, 1, true));
    const ringGeo = this.track(new THREE.TorusGeometry(0.75, 0.07, 6, 18));
    for (let i = 0; i < POOL_SIZE.sand_pillar; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xd97706, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xfde68a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const body = new THREE.Mesh(coneGeo, pMat);
      body.position.y = 2.05;
      const band1 = new THREE.Mesh(ringGeo, sMat);
      band1.rotation.x = Math.PI * 0.5;
      band1.position.y = 1.1;
      const band2 = new THREE.Mesh(ringGeo, sMat);
      band2.rotation.x = Math.PI * 0.5;
      band2.scale.setScalar(1.32);
      band2.position.y = 2.75;
      g.add(body, band1, band2);
      this.addSlot('sand_pillar', { group: g, primaryMat: pMat, secondaryMat: sMat, extra: [body, band1, band2] });
    }
  }

  private buildCannonBalls(): void {
    const ballGeo = this.track(new THREE.SphereGeometry(0.36, 12, 10));
    const haloGeo = this.track(new THREE.SphereGeometry(0.54, 10, 8));
    const trailGeo = this.track(new THREE.ConeGeometry(0.26, 1.05, 8));
    trailGeo.rotateZ(Math.PI * 0.5);
    for (let i = 0; i < POOL_SIZE.cannon_ball; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshStandardMaterial({
        color: 0x1e293b, roughness: 0.45, metalness: 0.85
      }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xfb923c, transparent: true, opacity: 0.78, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const ball = new THREE.Mesh(ballGeo, pMat);
      const glow = new THREE.Mesh(haloGeo, sMat);
      const trail = new THREE.Mesh(trailGeo, sMat);
      trail.position.x = -0.58;
      g.add(ball, glow, trail);
      this.addSlot('cannon_ball', { group: g, primaryMat: pMat, secondaryMat: sMat });
    }
  }

  private buildBatBlades(): void {
    const bodyGeo = this.track(new THREE.OctahedronGeometry(0.22, 0));
    const wingGeo = this.track(new THREE.BoxGeometry(0.56, 0.24, 0.05));
    for (let i = 0; i < POOL_SIZE.bat_blade; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xbe123c, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xfda4af, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const body = new THREE.Mesh(bodyGeo, sMat);
      const wl = new THREE.Mesh(wingGeo, pMat);
      wl.position.set(-0.18, 0.08, 0.16);
      wl.rotation.set(0.35, -0.45, 0.42);
      const wr = new THREE.Mesh(wingGeo, pMat);
      wr.position.set(-0.18, 0.08, -0.16);
      wr.rotation.set(-0.35, 0.45, 0.42);
      g.add(body, wl, wr);
      this.addSlot('bat_blade', { group: g, primaryMat: pMat, secondaryMat: sMat, extra: [wl, wr] });
    }
  }

  private buildLightningBolts(): void {
    const segGeo = this.track(new THREE.BoxGeometry(0.18, 1.9, 0.18));
    const haloGeo = this.track(new THREE.CylinderGeometry(0.28, 0.42, 7.6, 8));
    for (let i = 0; i < POOL_SIZE.lightning_bolt; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshBasicMaterial({
        color: 0x38bdf8, transparent: true, opacity: 0.62, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0xffffff, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const halo = new THREE.Mesh(haloGeo, pMat);
      halo.position.y = 3.8;
      const zigzag = new THREE.Group();
      for (let k = 0; k < 4; k++) {
        const seg = new THREE.Mesh(segGeo, sMat);
        seg.position.set((k % 2 === 0 ? 0.28 : -0.28), 0.95 + k * 1.65, 0);
        seg.rotation.z = k % 2 === 0 ? -0.34 : 0.34;
        zigzag.add(seg);
      }
      g.add(halo, zigzag);
      this.addSlot('lightning_bolt', { group: g, primaryMat: pMat, secondaryMat: sMat, extra: [zigzag] });
    }
  }

  private buildToxinSpikes(): void {
    const mainGeo = this.track(new THREE.ConeGeometry(0.32, 2.25, 5));
    const sideGeo = this.track(new THREE.ConeGeometry(0.2, 1.38, 5));
    for (let i = 0; i < POOL_SIZE.toxin_spike; i++) {
      const g = new THREE.Group();
      const pMat = this.track(new THREE.MeshStandardMaterial({
        color: 0x065f46, roughness: 0.35, metalness: 0.25, emissive: 0x047857, emissiveIntensity: 0.6
      }));
      const sMat = this.track(new THREE.MeshBasicMaterial({
        color: 0x34d399, transparent: true, opacity: 0.72, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      const m = new THREE.Mesh(mainGeo, pMat);
      m.position.y = 1.05;
      const s1 = new THREE.Mesh(sideGeo, sMat);
      s1.position.set(-0.28, 0.56, 0.12);
      s1.rotation.z = 0.28;
      const s2 = new THREE.Mesh(sideGeo, sMat);
      s2.position.set(0.28, 0.56, -0.12);
      s2.rotation.z = -0.28;
      g.add(m, s1, s2);
      this.addSlot('toxin_spike', { group: g, primaryMat: pMat, secondaryMat: sMat });
    }
  }

  sync(list: SpecialVfxSnapshot[], timeSec: number): void {
    const counts = new Map<SpecialVfxKind, number>();
    const safeTime = Number.isFinite(timeSec) ? timeSec : 0;
    const s = getWorldScale();

    for (let i = 0; i < list.length; i++) {
      const fx = list[i];
      if (!fx || !Number.isFinite(fx.x) || !Number.isFinite(fx.y)) continue;
      const pool = this.pools.get(fx.kind);
      if (!pool) continue;
      const used = counts.get(fx.kind) || 0;
      if (used >= pool.length) continue;
      counts.set(fx.kind, used + 1);

      const slot = pool[used];
      const lifeRatio = Math.max(0, Math.min(1, fx.life / Math.max(1, fx.maxLife)));
      const prog = 1 - lifeRatio;
      const wx = simToWorldX(fx.x);
      const wy = Math.max(0, Math.min(8.5, simToWorldY(fx.y)));
      const sc = Number.isFinite(fx.scale) ? (fx.scale as number) : 1;
      const dir = (fx.facing ?? 1) >= 0 ? 1 : -1;

      slot.group.visible = true;
      slot.group.position.set(wx, wy, 0.08);
      slot.group.rotation.set(0, 0, 0);
      slot.group.scale.setScalar(sc);

      if (fx.color && !fx.color.startsWith('rgba')) {
        slot.primaryMat.color.set(fx.color);
      }
      if (fx.secondaryColor && !fx.secondaryColor.startsWith('rgba')) {
        slot.secondaryMat.color.set(fx.secondaryColor);
      }

      switch (fx.kind) {
        case 'railgun_telegraph': {
          const pulse = 0.8 + 0.35 * Math.sin(safeTime * 28);
          slot.group.scale.set(sc * pulse, 1, sc * pulse);
          slot.primaryMat.opacity = Math.max(0.25, lifeRatio * 0.95);
          if (slot.extra && slot.extra[1]) slot.extra[1].rotation.z = safeTime * 7;
          break;
        }
        case 'railgun_beam': {
          const w = sc * (0.65 + 0.55 * lifeRatio);
          slot.group.scale.set(w, 1, w);
          slot.primaryMat.opacity = Math.max(0.15, lifeRatio * 0.85);
          slot.secondaryMat.opacity = Math.max(0.25, lifeRatio);
          if (slot.extra) {
            slot.extra[0].rotation.z = safeTime * 12;
            slot.extra[1].rotation.z = -safeTime * 16;
            slot.extra[2].rotation.z = safeTime * 18;
          }
          break;
        }
        case 'magma_pillar': {
          const rise = prog < 0.25 ? prog / 0.25 : 1;
          const fade = lifeRatio < 0.3 ? lifeRatio / 0.3 : 1;
          slot.group.scale.set(sc * (0.9 + 0.1 * fade), sc * Math.max(0.08, rise * fade), sc);
          slot.secondaryMat.opacity = 0.42 * lifeRatio;
          break;
        }
        case 'mirage_clone': {
          slot.group.rotation.y = dir > 0 ? Math.PI * 0.38 : -Math.PI * 0.38;
          slot.primaryMat.opacity = Math.min(0.85, lifeRatio * 1.15);
          slot.secondaryMat.opacity = Math.min(1, lifeRatio * 1.35);
          if (slot.extra) {
            slot.extra[0].rotation.z = 0.65 + prog * 0.9;
            slot.extra[1].rotation.z = -0.65 - prog * 0.9;
          }
          break;
        }
        case 'laser_charge': {
          const pulse = 0.65 + 0.55 * Math.sin(safeTime * 34);
          slot.group.scale.setScalar(sc * (0.55 + prog * 0.85) * pulse);
          if (slot.extra) {
            slot.extra[0].rotation.set(safeTime * 9, safeTime * 6, 0);
            slot.extra[1].rotation.set(-safeTime * 7, safeTime * 10, 0);
          }
          break;
        }
        case 'laser_beam': {
          slot.group.scale.set(sc, 0.72 + 0.4 * lifeRatio, 0.72 + 0.4 * lifeRatio);
          if (dir < 0) slot.group.rotation.y = Math.PI;
          slot.primaryMat.opacity = Math.max(0.14, lifeRatio * 0.5);
          slot.secondaryMat.opacity = Math.max(0.24, lifeRatio * 0.92);
          if (slot.extra) {
            slot.extra[0].rotation.x = safeTime * 14;
            slot.extra[1].position.x = 2.5 + (safeTime * 18) % 12;
          }
          break;
        }
        case 'ice_prison': {
          const pop = prog < 0.22 ? prog / 0.22 : 1;
          slot.group.scale.set(sc, sc * Math.max(0.1, pop), sc);
          slot.primaryMat.opacity = Math.min(0.92, lifeRatio * 1.4);
          slot.secondaryMat.opacity = 0.55 * lifeRatio;
          break;
        }
        case 'acid_flask': {
          slot.group.rotation.z = safeTime * 16 * dir;
          break;
        }
        case 'acid_geyser': {
          const burst = prog < 0.2 ? prog / 0.2 : lifeRatio;
          slot.primaryMat.opacity = Math.min(0.78, lifeRatio * 1.2);
          slot.secondaryMat.opacity = Math.min(0.9, burst);
          if (slot.extra && slot.extra[0]) {
            slot.extra[0].scale.set(1, Math.max(0.08, burst * 1.25), 1);
            slot.extra[0].position.y = Math.max(0.2, burst * 2.1);
          }
          break;
        }
        case 'vortex': {
          const pulse = 0.88 + 0.16 * Math.sin(safeTime * 18);
          slot.group.scale.setScalar(sc * pulse);
          if (slot.extra) {
            slot.extra[0].rotation.set(safeTime * 8, safeTime * 5, 0);
            slot.extra[1].rotation.set(-safeTime * 6, -safeTime * 9, 0.5);
          }
          break;
        }
        case 'meteor': {
          slot.group.rotation.z = Number.isFinite(fx.angle) ? (fx.angle as number) : -0.45;
          if (slot.extra && slot.extra[0]) {
            slot.extra[0].rotation.set(safeTime * 6, safeTime * 5, safeTime * 4);
          }
          break;
        }
        case 'blade_dome': {
          const expand = 0.35 + prog * 0.95;
          slot.group.scale.setScalar(sc * expand);
          slot.primaryMat.opacity = Math.max(0.1, lifeRatio * 0.48);
          slot.secondaryMat.opacity = Math.max(0.2, lifeRatio * 0.95);
          if (slot.extra) {
            slot.extra[0].rotation.y = safeTime * 16;
            slot.extra[1].rotation.y = -safeTime * 19;
          }
          break;
        }
        case 'sky_spear': {
          slot.group.rotation.z = Number.isFinite(fx.angle) ? (fx.angle as number) : -0.6;
          slot.primaryMat.opacity = Math.min(1, lifeRatio * 1.6);
          slot.secondaryMat.opacity = Math.min(1, lifeRatio * 1.6);
          break;
        }
        case 'tectonic_wall': {
          const rise = prog < 0.28 ? prog / 0.28 : 1;
          slot.group.scale.set(sc, Math.max(0.1, sc * rise), sc);
          slot.group.position.x = wx + (dir * 0 * s);
          slot.secondaryMat.opacity = 0.55 + 0.4 * Math.sin(safeTime * 22);
          break;
        }
        case 'chakram': {
          slot.group.rotation.y = safeTime * 26 * dir;
          slot.group.rotation.x = 0.14 * Math.sin(safeTime * 10);
          slot.primaryMat.opacity = Math.min(1, lifeRatio * 2.0);
          break;
        }
        case 'ember_ring': {
          const expand = 0.38 + prog * 1.48;
          slot.group.scale.set(sc * expand, sc * (0.8 + lifeRatio * 0.6), sc * expand);
          slot.group.rotation.y = safeTime * 14;
          slot.primaryMat.opacity = Math.max(0.15, lifeRatio * 0.92);
          slot.secondaryMat.opacity = Math.max(0.2, lifeRatio * 0.95);
          break;
        }
        case 'sonic_wave': {
          const grow = 0.65 + prog * 1.05;
          slot.group.scale.set(sc * grow, sc * grow, sc);
          if (dir < 0) slot.group.rotation.y = Math.PI;
          slot.primaryMat.opacity = Math.max(0.14, lifeRatio * 0.95);
          slot.secondaryMat.opacity = Math.max(0.18, lifeRatio);
          break;
        }
        case 'shield_ram': {
          slot.group.scale.setScalar(sc * (0.95 + 0.1 * Math.sin(safeTime * 24)));
          if (dir < 0) slot.group.rotation.y = Math.PI;
          slot.primaryMat.opacity = Math.max(0.18, lifeRatio * 0.72);
          slot.secondaryMat.opacity = Math.max(0.25, lifeRatio);
          break;
        }
        case 'star_shaft': {
          const pulse = 0.65 + 0.45 * lifeRatio;
          slot.group.scale.set(sc * pulse, sc, sc * pulse);
          slot.primaryMat.opacity = Math.max(0.12, lifeRatio * 0.8);
          slot.secondaryMat.opacity = Math.max(0.2, lifeRatio);
          if (slot.extra && slot.extra[0]) {
            slot.extra[0].rotation.set(safeTime * 8, safeTime * 10, 0);
          }
          break;
        }
        case 'fire_cone': {
          const flare = 0.55 + prog * 0.75;
          slot.group.scale.set(sc * flare, sc * flare, sc * flare);
          slot.group.rotation.y = dir < 0 ? Math.PI : 0;
          slot.group.rotation.z = Number.isFinite(fx.angle) ? (fx.angle as number) : 0.36;
          slot.primaryMat.opacity = Math.max(0.12, lifeRatio * 0.76);
          slot.secondaryMat.opacity = Math.max(0.2, lifeRatio * 0.95);
          if (slot.extra && slot.extra[0]) {
            slot.extra[0].rotation.x = safeTime * 18;
          }
          break;
        }
        case 'chain_harpoon': {
          const tx = Number.isFinite(fx.targetX) ? simToWorldX(fx.targetX as number) : wx + dir * 3.0;
          const dx = tx - wx;
          const len = Math.max(0.25, Math.abs(dx));
          slot.group.rotation.y = dx < 0 ? Math.PI : 0;
          slot.group.scale.setScalar(1);
          if (slot.extra) {
            slot.extra[0].scale.set(len, 1, 1);
            slot.extra[1].position.x = len;
            slot.extra[2].position.x = Math.max(0.15, len - 0.28);
          }
          slot.secondaryMat.opacity = Math.min(1, lifeRatio * 1.4);
          break;
        }
        case 'solar_halo': {
          const pop = 0.65 + 0.5 * Math.sin(Math.min(1, prog * 2.5) * Math.PI * 0.5);
          slot.group.scale.setScalar(sc * pop);
          slot.primaryMat.opacity = Math.min(0.95, lifeRatio * 1.35);
          slot.secondaryMat.opacity = Math.min(1, lifeRatio * 1.45);
          if (slot.extra && slot.extra[0]) {
            slot.extra[0].rotation.z = safeTime * 9;
          }
          break;
        }
        case 'sand_pillar': {
          const rise = prog < 0.2 ? prog / 0.2 : 1;
          slot.group.scale.set(sc * (0.85 + 0.22 * Math.sin(safeTime * 14)), sc * Math.max(0.15, rise), sc);
          slot.primaryMat.opacity = Math.max(0.12, lifeRatio * 0.72);
          slot.secondaryMat.opacity = Math.max(0.18, lifeRatio * 0.9);
          if (slot.extra) {
            slot.extra[0].rotation.y = safeTime * 18;
            slot.extra[1].rotation.z = safeTime * 12;
            slot.extra[2].rotation.z = -safeTime * 14;
          }
          break;
        }
        case 'cannon_ball': {
          slot.group.rotation.y = dir < 0 ? Math.PI : 0;
          slot.group.rotation.z = Number.isFinite(fx.angle) ? (fx.angle as number) : 0;
          slot.secondaryMat.opacity = 0.72 + 0.25 * Math.sin(safeTime * 30);
          break;
        }
        case 'bat_blade': {
          slot.group.rotation.y = dir < 0 ? Math.PI : 0;
          slot.group.rotation.z = Number.isFinite(fx.angle) ? (fx.angle as number) : 0;
          if (slot.extra) {
            const flap = Math.sin(safeTime * 34) * 0.65;
            slot.extra[0].rotation.x = 0.35 + flap;
            slot.extra[1].rotation.x = -0.35 - flap;
          }
          slot.primaryMat.opacity = Math.min(1, lifeRatio * 2.0);
          break;
        }
        case 'lightning_bolt': {
          const flicker = 0.72 + 0.45 * Math.abs(Math.sin(safeTime * 48));
          slot.group.scale.set(sc * flicker, sc, sc * flicker);
          slot.primaryMat.opacity = Math.max(0.12, lifeRatio * 0.78);
          slot.secondaryMat.opacity = Math.max(0.25, lifeRatio);
          if (slot.extra && slot.extra[0]) {
            slot.extra[0].rotation.y = Math.floor(safeTime * 22) * 1.1;
          }
          break;
        }
        case 'toxin_spike': {
          const pop = prog < 0.24 ? prog / 0.24 : 1;
          const fade = lifeRatio < 0.3 ? lifeRatio / 0.3 : 1;
          slot.group.scale.set(sc, sc * Math.max(0.08, pop * fade), sc);
          slot.secondaryMat.opacity = Math.max(0.1, lifeRatio * 0.8);
          break;
        }
      }
    }

    // Hide unused pool slots cleanly
    this.pools.forEach((pool, kind) => {
      const used = counts.get(kind) || 0;
      for (let i = used; i < pool.length; i++) {
        pool[i].group.visible = false;
      }
    });
  }

  dispose(): void {
    this.disposables.forEach((d) => d.dispose());
    this.disposables.length = 0;
  }
}
