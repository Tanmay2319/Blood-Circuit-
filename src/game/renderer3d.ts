import * as THREE from 'three';
import {
  ArenaId,
  buildStudioEnvironmentScene,
  createContactShadowTexture,
  createPedestalRingTexture,
  createSlashArcTexture,
  detectSoftwareWebGL
} from './materials3d';
import { BuiltArena3D, buildArena3D, disposeArena3D, updateArena3D } from './arenas3d';
import {
  FighterDefLike,
  FighterRig3D,
  FighterSnapshot,
  createFighterRig3D,
  disposeFighterRig3D,
  getWorldScale,
  simToWorldX,
  simToWorldY,
  updateFighterRig3D
} from './models3d';
import { resolveSkinPalette, SkinId } from './combatMath';
import { SpecialVfxPool3D, SpecialVfxSnapshot } from './specialVfx3d';

export type CameraMode3D = 'dynamic' | 'classic' | 'hero';

export interface ProjectileSnapshot {
  x: number;
  y: number;
  vx: number;
  radius: number;
  life: number;
  kind?: string;
}

export interface ParticleSnapshot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  isSpark?: boolean;
  isBlood?: boolean;
  isDebris?: boolean;
  isSmoke?: boolean;
  isMist?: boolean;
  rot?: number;
}

export interface ShockwaveSnapshot {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  life: number;
  maxLife: number;
  color: string;
}

export interface ImpactFlashSnapshot {
  x: number;
  y: number;
  radius: number;
  life: number;
  maxLife: number;
  color: string;
  angle: number;
}

export interface AfterimageSnapshot {
  x: number;
  y: number;
  facing: number;
  alpha: number;
  def: { id: string; color: string; accent: string; height: number; width: number };
  skinId?: SkinId;
}

export interface HitboxSnapshot {
  x: number;
  y: number;
  w: number;
  h: number;
  isAttack: boolean;
}

export interface CinematicDirective3D {
  active: boolean;
  focusX: number;
  focusY: number;
  kind: 'ult' | 'ko' | 'phase2';
  progress: number;
  koStyle?: string;
}

export interface RenderFrame3D {
  arenaId: ArenaId;
  timeSec: number;
  isMenu: boolean;
  isSelect?: boolean;
  showLiveDuel: boolean;
  koActive: boolean;
  bossPhase?: number;
  specialActive: boolean;
  shakeTrauma: number;
  crowdHype: number;
  lightningAlpha: number;
  hazardPhase: 'idle' | 'telegraph' | 'active';
  hazardX: number;
  wallHealthLeft: number;
  wallHealthRight: number;
  floorCracks: Array<{ x: number; width?: number }>;
  bloodStains: Array<{ x: number; rx?: number; alpha?: number }>;
  p1: FighterSnapshot | null;
  p2: FighterSnapshot | null;
  assistP1?: FighterSnapshot | null;
  assistP2?: FighterSnapshot | null;
  cinematic?: CinematicDirective3D | null;
  projectiles: ProjectileSnapshot[];
  particles: ParticleSnapshot[];
  shockwaves: ShockwaveSnapshot[];
  impactFlashes: ImpactFlashSnapshot[];
  afterimages: AfterimageSnapshot[];
  hitboxes?: HitboxSnapshot[];
  specialVfx?: SpecialVfxSnapshot[];
}

const MAX_PROJECTILES = 16;
const MAX_SHOCKWAVES = 16;
const MAX_FLASHES = 18;
const MAX_AFTERIMAGES = 16;
const MAX_PARTICLES = 180;
const MAX_HITBOXES = 6;

const _mat4 = new THREE.Matrix4();
const _vec3 = new THREE.Vector3();
const _scale3 = new THREE.Vector3();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();
const _color = new THREE.Color();

function disposeTempScene(scene: THREE.Scene): void {
  const seenGeo = new Set<THREE.BufferGeometry>();
  const seenMat = new Set<THREE.Material>();
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry && !seenGeo.has(mesh.geometry)) {
      seenGeo.add(mesh.geometry);
      mesh.geometry.dispose();
    }
    if (mesh.material) {
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      mats.forEach((m) => {
        if (m && !seenMat.has(m)) {
          seenMat.add(m);
          m.dispose();
        }
      });
    }
  });
}

export class Astra3DRenderer {
  private canvas: HTMLCanvasElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget;
  private maxAniso: number;
  readonly isSoftwareGl: boolean;

  private shadowTex: THREE.CanvasTexture;
  private slashTex: THREE.CanvasTexture;

  private currentArena: BuiltArena3D | null = null;
  private p1Rig: FighterRig3D | null = null;
  private p2Rig: FighterRig3D | null = null;
  private assist1Rig: FighterRig3D | null = null;
  private assist2Rig: FighterRig3D | null = null;

  private koVfxGroup: THREE.Group;
  private koVfxPillarMat: THREE.MeshBasicMaterial;
  private koVfxRingMat: THREE.MeshBasicMaterial;
  private koVfxRingMesh: THREE.Mesh;
  private koVfxPillarMesh: THREE.Mesh;
  private cinematicSpotLight: THREE.SpotLight;

  private cameraMode: CameraMode3D = 'dynamic';
  private camPos = new THREE.Vector3(0, 3.0, 14.5);
  private camLook = new THREE.Vector3(0, 1.35, 0);
  private lastTimeSec = 0;

  // Pooled 3D VFX
  private projPool: Array<{ group: THREE.Group; coreMat: THREE.MeshBasicMaterial; haloMat: THREE.MeshBasicMaterial; ring: THREE.Mesh }> = [];
  private shockPool: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }> = [];
  private flashPool: Array<{ group: THREE.Group; matA: THREE.MeshBasicMaterial; matB: THREE.MeshBasicMaterial }> = [];
  private afterPool: Array<{ group: THREE.Group; mat: THREE.MeshBasicMaterial }> = [];
  private hitboxPool: Array<{ mesh: THREE.LineSegments; mat: THREE.LineBasicMaterial }> = [];

  private particleInst: THREE.InstancedMesh;
  private sparkInst: THREE.InstancedMesh;
  private debrisInst: THREE.InstancedMesh;
  private specialVfxPool: SpecialVfxPool3D;

  private hitLight: THREE.PointLight;
  private selectStageGroup: THREE.Group;
  private selRimL: THREE.PointLight;
  private selRimR: THREE.PointLight;
  private pedRingLeft: THREE.Mesh;
  private pedRingRight: THREE.Mesh;
  private pedTexLeft: THREE.CanvasTexture;
  private pedTexRight: THREE.CanvasTexture;
  private selectDisposables: Array<THREE.BufferGeometry | THREE.Material> = [];

  private pendingSyncTimer: number | null = null;
  private disposed = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true
    });

    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    this.isSoftwareGl = detectSoftwareWebGL(this.renderer);
    this.maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(canvas.clientWidth || 1280, canvas.clientHeight || 720, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.14;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 1280 / 720, 0.25, 160);
    this.camera.position.copy(this.camPos);
    this.camera.lookAt(this.camLook);

    // Custom studio reflection environment with warm overhead softbox + cool/amber rim strips
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    const studioEnv = buildStudioEnvironmentScene();
    this.envRT = this.pmrem.fromScene(studioEnv, 0.03);
    disposeTempScene(studioEnv);
    this.scene.environment = this.envRT.texture;
    if ('environmentIntensity' in this.scene) {
      (this.scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = 0.78;
    }

    this.shadowTex = createContactShadowTexture();
    this.slashTex = createSlashArcTexture();

    // Pre-allocate Projectile Pool
    const pCoreGeo = new THREE.SphereGeometry(0.28, 12, 10);
    const pHaloGeo = new THREE.SphereGeometry(0.46, 12, 10);
    const pRingGeo = new THREE.TorusGeometry(0.44, 0.04, 6, 18);
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      const g = new THREE.Group();
      const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const core = new THREE.Mesh(pCoreGeo, coreMat);
      const halo = new THREE.Mesh(pHaloGeo, haloMat);
      const ring = new THREE.Mesh(pRingGeo, haloMat);
      g.add(core, halo, ring);
      g.visible = false;
      this.scene.add(g);
      this.projPool.push({ group: g, coreMat, haloMat, ring });
    }

    // Pre-allocate Shockwave Ring Pool
    const swGeo = new THREE.TorusGeometry(1, 0.06, 8, 32);
    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(swGeo, mat);
      mesh.rotation.x = Math.PI * 0.5;
      mesh.visible = false;
      this.scene.add(mesh);
      this.shockPool.push({ mesh, mat });
    }

    // Pre-allocate Impact Starburst Pool
    const flGeoA = new THREE.PlaneGeometry(1.6, 0.22);
    const flGeoB = new THREE.PlaneGeometry(0.22, 1.35);
    for (let i = 0; i < MAX_FLASHES; i++) {
      const g = new THREE.Group();
      const matA = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.9,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      const matB = new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide
      });
      g.add(new THREE.Mesh(flGeoA, matA), new THREE.Mesh(flGeoB, matB));
      g.visible = false;
      this.scene.add(g);
      this.flashPool.push({ group: g, matA, matB });
    }

    // Pre-allocate Dash Afterimage Silhouette Pool
    const afterBodyGeo = new THREE.CapsuleGeometry(0.32, 1.35, 4, 8);
    const afterHeadGeo = new THREE.SphereGeometry(0.2, 8, 6);
    for (let i = 0; i < MAX_AFTERIMAGES; i++) {
      const g = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({
        color: 0xef4444,
        transparent: true,
        opacity: 0.35,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const body = new THREE.Mesh(afterBodyGeo, mat);
      body.position.y = 1.0;
      const head = new THREE.Mesh(afterHeadGeo, mat);
      head.position.y = 2.02;
      g.add(body, head);
      g.visible = false;
      this.scene.add(g);
      this.afterPool.push({ group: g, mat });
    }

    // Pre-allocate Training Lab Hitbox Wireframe Pool
    const unitBoxEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 0.9));
    for (let i = 0; i < MAX_HITBOXES; i++) {
      const mat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92 });
      const mesh = new THREE.LineSegments(unitBoxEdges, mat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.hitboxPool.push({ mesh, mat });
    }

    // Instanced Particle Pools (blood/mist/smoke, sparks, debris)
    this.particleInst = new THREE.InstancedMesh(
      new THREE.SphereGeometry(0.11, 6, 5),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88 }),
      MAX_PARTICLES
    );
    this.particleInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleInst.count = 0;
    this.scene.add(this.particleInst);

    this.sparkInst = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.32, 0.045, 0.045),
      new THREE.MeshBasicMaterial({ color: 0xffffff, blending: THREE.AdditiveBlending, depthWrite: false }),
      MAX_PARTICLES
    );
    this.sparkInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.sparkInst.count = 0;
    this.scene.add(this.sparkInst);

    this.debrisInst = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(0.12, 0),
      new THREE.MeshStandardMaterial({ color: 0x52525b, roughness: 0.85, metalness: 0.15 }),
      MAX_PARTICLES
    );
    this.debrisInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.debrisInst.count = 0;
    this.scene.add(this.debrisInst);

    this.specialVfxPool = new SpecialVfxPool3D(this.scene);

    // Dynamic impact light illuminating wet floors & fighters during hits, projectiles, and hazards
    this.hitLight = new THREE.PointLight(0xff5533, 0, 14, 1.65);
    this.hitLight.position.set(0, 1.8, 0.9);
    this.scene.add(this.hitLight);

    // Cinematic Ult / Phase-2 / KO Hero Spotlight
    this.cinematicSpotLight = new THREE.SpotLight(0xfff1d6, 0, 26, Math.PI * 0.24, 0.55, 1.2);
    this.cinematicSpotLight.position.set(0, 7.5, 4.5);
    this.scene.add(this.cinematicSpotLight);
    this.scene.add(this.cinematicSpotLight.target);

    // Pooled Cosmetic KO Finisher VFX Burst (Pillar + Shock Ring)
    this.koVfxGroup = new THREE.Group();
    this.koVfxGroup.visible = false;
    const koPillarGeo = new THREE.CylinderGeometry(0.95, 1.35, 14, 16, 1, true);
    this.koVfxPillarMat = new THREE.MeshBasicMaterial({
      color: 0xf97316,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide
    });
    this.koVfxPillarMesh = new THREE.Mesh(koPillarGeo, this.koVfxPillarMat);
    this.koVfxPillarMesh.position.y = 7.0;
    const koRingGeo = new THREE.TorusGeometry(1.6, 0.14, 10, 32);
    this.koVfxRingMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.koVfxRingMesh = new THREE.Mesh(koRingGeo, this.koVfxRingMat);
    this.koVfxRingMesh.rotation.x = Math.PI * 0.5;
    this.koVfxRingMesh.position.y = 0.25;
    this.koVfxGroup.add(this.koVfxPillarMesh, this.koVfxRingMesh);
    this.selectDisposables.push(koPillarGeo, this.koVfxPillarMat, koRingGeo, this.koVfxRingMat);
    this.scene.add(this.koVfxGroup);

    // 3D Character Select Showcase Pedestals + Crisp Hero Lighting
    this.selectStageGroup = new THREE.Group();
    this.selectStageGroup.visible = false;
    this.pedTexLeft = createPedestalRingTexture('#ef4444');
    this.pedTexRight = createPedestalRingTexture('#f59e0b');
    const pedBaseGeo = new THREE.CylinderGeometry(1.38, 1.56, 0.16, 28);
    const pedTopGeo = new THREE.CylinderGeometry(1.28, 1.32, 0.04, 28);
    const pedRingGeo = new THREE.PlaneGeometry(3.4, 3.4);
    const pedBaseMat = new THREE.MeshStandardMaterial({ color: 0x161820, roughness: 0.32, metalness: 0.85 });
    const pedTopMat = new THREE.MeshStandardMaterial({ color: 0x262936, roughness: 0.25, metalness: 0.78 });
    const pedRingMatL = new THREE.MeshBasicMaterial({
      map: this.pedTexLeft,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const pedRingMatR = new THREE.MeshBasicMaterial({
      map: this.pedTexRight,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.selectDisposables.push(pedBaseGeo, pedTopGeo, pedRingGeo, pedBaseMat, pedTopMat, pedRingMatL, pedRingMatR);

    const buildPedestal = (xPos: number, ringMat: THREE.MeshBasicMaterial) => {
      const pg = new THREE.Group();
      pg.position.set(xPos, 0, 0);
      const base = new THREE.Mesh(pedBaseGeo, pedBaseMat);
      base.position.y = 0.08;
      const top = new THREE.Mesh(pedTopGeo, pedTopMat);
      top.position.y = 0.16;
      const ring = new THREE.Mesh(pedRingGeo, ringMat);
      ring.rotation.x = -Math.PI * 0.5;
      ring.position.y = 0.185;
      pg.add(base, top, ring);
      this.selectStageGroup.add(pg);
      return ring;
    };
    this.pedRingLeft = buildPedestal(-2.55, pedRingMatL);
    this.pedRingRight = buildPedestal(2.55, pedRingMatR);

    // Showcase dramatic 3-point hero lighting so brushed steel, scratches, veins & scars gleam
    const selKey = new THREE.DirectionalLight(0xfff5e4, 2.15);
    selKey.position.set(1.6, 5.4, 8.6);
    const selCoolFill = new THREE.DirectionalLight(0x93c5fd, 1.05);
    selCoolFill.position.set(-5.8, 3.0, 5.4);
    this.selRimL = new THREE.PointLight(0xef4444, 38, 14, 1.38);
    this.selRimL.position.set(-3.8, 3.1, -1.65);
    this.selRimR = new THREE.PointLight(0xf59e0b, 38, 14, 1.38);
    this.selRimR.position.set(3.8, 3.1, -1.65);
    const selUnderBounce = new THREE.PointLight(0xdbeafe, 6.2, 11.5, 1.4);
    selUnderBounce.position.set(0, 0.72, 2.8);
    this.selectStageGroup.add(selKey, selCoolFill, this.selRimL, this.selRimR, selUnderBounce);
    this.scene.add(this.selectStageGroup);

    // Preload default arena
    this.ensureArena('pit');
  }

  setCameraMode(mode: CameraMode3D): void {
    this.cameraMode = mode;
  }

  getCameraMode(): CameraMode3D {
    return this.cameraMode;
  }

  resize(width: number, height: number): void {
    if (this.disposed || width <= 0 || height <= 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  private ensureArena(arenaId: ArenaId): BuiltArena3D {
    if (this.currentArena && this.currentArena.id === arenaId) {
      return this.currentArena;
    }
    if (this.currentArena) {
      this.scene.remove(this.currentArena.group);
      disposeArena3D(this.currentArena);
    }
    const built = buildArena3D(arenaId, this.maxAniso, !this.isSoftwareGl);
    this.currentArena = built;
    this.scene.add(built.group);
    this.scene.background = built.bgColor;
    this.scene.fog = new THREE.FogExp2(built.fogColor.getHex(), built.fogDensity);
    return built;
  }

  private ensureFighterRig(
    slot: 1 | 2 | 3 | 4,
    snap: FighterSnapshot,
    isP2Mirror: boolean
  ): FighterRig3D {
    const existing = slot === 1 ? this.p1Rig : slot === 2 ? this.p2Rig : slot === 3 ? this.assist1Rig : this.assist2Rig;
    const skinId: SkinId = snap.skinId || 'classic';
    if (
      existing &&
      existing.fighterId === snap.def.id &&
      existing.skinId === skinId &&
      existing.isP2Mirror === isP2Mirror
    ) {
      return existing;
    }
    if (existing) {
      this.scene.remove(existing.root);
      this.scene.remove(existing.shadowMesh);
      disposeFighterRig3D(existing);
    }
    const rig = createFighterRig3D(snap.def, skinId, isP2Mirror, this.shadowTex, this.slashTex);
    this.scene.add(rig.root);
    this.scene.add(rig.shadowMesh);
    if (slot === 1) this.p1Rig = rig;
    else if (slot === 2) this.p2Rig = rig;
    else if (slot === 3) this.assist1Rig = rig;
    else this.assist2Rig = rig;
    return rig;
  }

  render(frame: RenderFrame3D): void {
    if (this.disposed) return;

    const safeTime = Number.isFinite(frame.timeSec) ? frame.timeSec : this.lastTimeSec + 0.016;
    const dt = this.lastTimeSec > 0 ? Math.min(0.05, Math.max(0.001, safeTime - this.lastTimeSec)) : 0.016;
    this.lastTimeSec = safeTime;

    const arena = this.ensureArena(frame.arenaId);
    updateArena3D(
      arena,
      {
        timeSec: frame.timeSec,
        crowdHype: frame.crowdHype,
        lightningAlpha: frame.lightningAlpha,
        hazardPhase: frame.hazardPhase,
        hazardX: frame.hazardX,
        wallHealthLeft: frame.wallHealthLeft,
        wallHealthRight: frame.wallHealthRight,
        floorCracks: frame.floorCracks,
        bloodStains: frame.bloodStains,
        bossPhase: frame.bossPhase
      },
      dt
    );

    const isSelect = Boolean(frame.isSelect);
    this.selectStageGroup.visible = isSelect;
    if ('environmentIntensity' in this.scene) {
      (this.scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = isSelect ? 0.88 : 0.78;
    }
    if (isSelect) {
      this.pedRingLeft.rotation.z = frame.timeSec * 0.45;
      this.pedRingRight.rotation.z = -frame.timeSec * 0.45;
      if (frame.p1) {
        const pal1 = resolveSkinPalette(frame.p1.def.color, frame.p1.def.accent, frame.p1.skinId || 'classic');
        this.selRimL.color.set(pal1.accent);
      }
      if (frame.p2) {
        const pal2 = resolveSkinPalette(frame.p2.def.color, frame.p2.def.accent, frame.p2.skinId || 'classic');
        this.selRimR.color.set(pal2.accent);
      }
    }

    const mirror = Boolean(frame.p1 && frame.p2 && frame.p1.def.id === frame.p2.def.id);
    if (frame.p1) {
      const r1 = this.ensureFighterRig(1, frame.p1, false);
      updateFighterRig3D(r1, frame.p1, frame.timeSec, isSelect);
      if (isSelect) {
        r1.root.position.set(-2.55, 0.16, 0);
        r1.shadowMesh.position.set(-2.55, 0.186, 0);
        r1.shadowMat.opacity = 0.72;
      }
    } else if (this.p1Rig) {
      this.p1Rig.root.visible = false;
      this.p1Rig.shadowMesh.visible = false;
    }
    if (frame.p2) {
      const r2 = this.ensureFighterRig(2, frame.p2, mirror);
      updateFighterRig3D(r2, frame.p2, frame.timeSec, isSelect);
      if (isSelect) {
        r2.root.position.set(2.55, 0.16, 0);
        r2.shadowMesh.position.set(2.55, 0.186, 0);
        r2.shadowMat.opacity = 0.72;
      }
    } else if (this.p2Rig) {
      this.p2Rig.root.visible = false;
      this.p2Rig.shadowMesh.visible = false;
    }

    // Optional 3v3 Tag-Team Assist Fighter Rigs
    if (!isSelect && frame.assistP1) {
      const a1 = this.ensureFighterRig(3, frame.assistP1, false);
      updateFighterRig3D(a1, frame.assistP1, frame.timeSec, false);
    } else if (this.assist1Rig) {
      this.assist1Rig.root.visible = false;
      this.assist1Rig.shadowMesh.visible = false;
    }
    if (!isSelect && frame.assistP2) {
      const a2 = this.ensureFighterRig(4, frame.assistP2, true);
      updateFighterRig3D(a2, frame.assistP2, frame.timeSec, false);
    } else if (this.assist2Rig) {
      this.assist2Rig.root.visible = false;
      this.assist2Rig.shadowMesh.visible = false;
    }

    // Cinematic Spotlight Dim & Equipped KO Finisher VFX Pillar
    const cin = frame.cinematic;
    if (!isSelect && cin && cin.active) {
      const fx = Number.isFinite(cin.focusX) ? simToWorldX(cin.focusX) : 0;
      const fy = Number.isFinite(cin.focusY) ? Math.max(1.1, simToWorldY(cin.focusY)) : 1.5;
      const prog = Number.isFinite(cin.progress) ? Math.max(0, Math.min(1, cin.progress)) : 0.5;
      this.cinematicSpotLight.target.position.set(fx, fy, 0);
      this.cinematicSpotLight.position.set(fx * 0.5, 6.8, 4.8);
      this.cinematicSpotLight.color.setHex(cin.kind === 'phase2' ? 0xf97316 : cin.kind === 'ko' ? 0xfef08a : 0xe0f2fe);
      this.cinematicSpotLight.intensity = 42 * Math.sin(prog * Math.PI * 0.85 + 0.15);
      // Set non-compounding dimmed ambient from stored base intensity (prevents *= 0.42 blackout!)
      arena.hemiLight.intensity = arena.baseHemiInt * 0.48;

      if (cin.kind === 'ko' || cin.kind === 'phase2') {
        const style = cin.koStyle || 'classic';
        const colA = style === 'lightning_pillar' ? 0x38bdf8 : style === 'frost_burst' ? 0x7dd3fc : style === 'abyssal_implosion' ? 0xa855f7 : style === 'meteor_shatter' ? 0xf97316 : 0xef4444;
        const colB = style === 'lightning_pillar' ? 0xffffff : style === 'frost_burst' ? 0xe0f2fe : style === 'abyssal_implosion' ? 0xf43f5e : 0xfef08a;
        const p = Math.max(0, Math.min(1, cin.progress));
        this.koVfxGroup.visible = style !== 'classic' || cin.kind === 'phase2';
        this.koVfxGroup.position.set(fx, 0, 0);
        this.koVfxPillarMat.color.setHex(colA);
        this.koVfxPillarMat.opacity = Math.max(0, (1 - p) * (style === 'lightning_pillar' ? 0.92 : 0.65));
        const pRad = style === 'abyssal_implosion' ? Math.max(0.15, 2.4 * (1 - p)) : 0.6 + p * 1.4;
        this.koVfxPillarMesh.scale.set(pRad, 1, pRad);
        this.koVfxRingMat.color.setHex(colB);
        this.koVfxRingMat.opacity = Math.max(0, (1 - p) * 0.9);
        const rSc = style === 'abyssal_implosion' ? Math.max(0.2, 3.8 * (1 - p)) : 0.6 + p * 4.2;
        this.koVfxRingMesh.scale.set(rSc, rSc, 1);
      } else {
        this.koVfxGroup.visible = false;
      }
    } else {
      this.cinematicSpotLight.intensity = 0;
      this.koVfxGroup.visible = false;
    }

    // Dynamic hit/projectile/hazard light flare illuminating wet deck & armor
    this.updateHitLight(frame);

    // Update Camera smoothly with fighting-game framing
    this.updateCamera(frame, dt);

    // Update 3D VFX Pools (cleared cleanly on select screen)
    this.syncProjectiles(isSelect ? [] : frame.projectiles, frame.timeSec);
    this.syncShockwaves(isSelect ? [] : frame.shockwaves);
    this.syncFlashes(isSelect ? [] : frame.impactFlashes);
    this.syncAfterimages(isSelect ? [] : frame.afterimages);
    this.syncParticles(isSelect ? [] : frame.particles);
    this.syncHitboxes(isSelect ? [] : (frame.hitboxes || []));
    this.specialVfxPool.sync(isSelect ? [] : (frame.specialVfx || []), frame.timeSec);

    this.renderer.render(this.scene, this.camera);
  }

  private updateHitLight(frame: RenderFrame3D): void {
    if (frame.isSelect) {
      this.hitLight.intensity = 0;
      return;
    }
    if (frame.impactFlashes.length > 0) {
      const fl = frame.impactFlashes[frame.impactFlashes.length - 1];
      const t = Math.max(0, fl.life / Math.max(1, fl.maxLife));
      this.hitLight.position.set(simToWorldX(fl.x), Math.max(0.8, simToWorldY(fl.y)), 0.85);
      this.hitLight.color.set(fl.color || '#f97316');
      this.hitLight.intensity = 22 * t;
    } else if (frame.hazardPhase === 'active') {
      this.hitLight.position.set(simToWorldX(frame.hazardX), 2.2, 0.5);
      this.hitLight.color.set(0xf59e0b);
      this.hitLight.intensity = 18 + Math.sin(frame.timeSec * 28) * 6;
    } else if (frame.projectiles.length > 0) {
      const pr = frame.projectiles[0];
      this.hitLight.position.set(simToWorldX(pr.x), Math.max(0.9, simToWorldY(pr.y)), 0.8);
      this.hitLight.color.set(pr.kind === 'frost' ? 0x38bdf8 : pr.kind === 'acid' ? 0x84cc16 : 0xf97316);
      this.hitLight.intensity = 12;
    } else {
      this.hitLight.intensity *= 0.78;
    }
  }

  renderSnapshot(): string {
    if (this.disposed) return '';
    this.renderer.render(this.scene, this.camera);
    return this.canvas.toDataURL('image/png');
  }

  private updateCamera(frame: RenderFrame3D, dt: number): void {
    let targetX = 0;
    let targetY = 3.05;
    let targetZ = 14.2;
    let lookX = 0;
    let lookY = 1.48;
    let targetFov = 40;

    if (frame.p1 && frame.p2) {
      const p1x = Number.isFinite(frame.p1.x) ? frame.p1.x : 340;
      const p2x = Number.isFinite(frame.p2.x) ? frame.p2.x : 940;
      const p1y = Number.isFinite(frame.p1.y) ? frame.p1.y : 610;
      const p2y = Number.isFinite(frame.p2.y) ? frame.p2.y : 610;
      const x1 = simToWorldX(p1x);
      const x2 = simToWorldX(p2x);
      const y1 = Math.max(0, Math.min(8.5, simToWorldY(p1y)));
      const y2 = Math.max(0, Math.min(8.5, simToWorldY(p2y)));
      const midX = (x1 + x2) * 0.5;
      const dist = Math.abs(x1 - x2);

      if (frame.isSelect) {
        // Place both full-body 3D fighters + glowing pedestal rings cleanly inside the upper showcase band
        targetX = Math.sin(frame.timeSec * 0.25) * 0.16;
        targetY = 1.92;
        targetZ = 11.45;
        lookX = 0;
        lookY = -0.58;
        targetFov = 38;
      } else if (frame.isMenu) {
        // Heroic closer title-screen attract framing
        targetX = midX * 0.45 + Math.sin(frame.timeSec * 0.34) * 1.4;
        targetY = 2.15 + Math.cos(frame.timeSec * 0.27) * 0.22;
        targetZ = 9.8 + Math.sin(frame.timeSec * 0.22) * 0.65;
        lookX = midX * 0.5;
        lookY = 1.48;
        targetFov = 41;
      } else {
        lookX = THREE.MathUtils.clamp(midX, -5.0, 5.0);
        lookY = 1.46 + Math.max(y1, y2) * 0.24;

        const baseZ = THREE.MathUtils.clamp(8.0 + dist * 0.44, 8.6, 12.6);
        if (this.cameraMode === 'classic') {
          targetX = lookX;
          targetY = 1.95;
          targetZ = baseZ + 0.65;
          targetFov = 36;
        } else if (this.cameraMode === 'hero') {
          targetX = lookX * 1.04 + Math.sin(frame.timeSec * 0.4) * 0.14;
          targetY = 1.62;
          targetZ = baseZ - 1.15;
          lookY += 0.2;
          targetFov = 45;
        } else {
          // Heroic low-angle broadcast framing making fighters loom larger & more menacing
          targetX = lookX * 0.94;
          targetY = 2.08 + Math.max(y1, y2) * 0.22;
          targetZ = baseZ;
          targetFov = 39;
        }

        if (frame.cinematic && frame.cinematic.active) {
          // Dramatic orbiting 3D close-up camera; keep both fighters framed during 'ult' so beams & foes stay visible!
          const cx = simToWorldX(frame.cinematic.focusX);
          const cy = Math.max(1.25, simToWorldY(frame.cinematic.focusY));
          const isUlt = frame.cinematic.kind === 'ult';
          const orbitAng = (frame.cinematic.progress - 0.5) * (frame.cinematic.kind === 'ko' ? 0.95 : isUlt ? 0.42 : 0.68);
          const radius = frame.cinematic.kind === 'phase2' ? 6.2 : frame.cinematic.kind === 'ko' ? 6.8 : Math.max(baseZ + 0.4, 9.6);
          lookX = THREE.MathUtils.clamp(isUlt ? (midX * 0.78 + cx * 0.22) : cx, -5.0, 5.0);
          lookY = isUlt ? (1.52 + Math.max(y1, y2) * 0.22) : (cy + 0.35);
          targetX = lookX + Math.sin(orbitAng) * radius * (isUlt ? 0.28 : 0.58);
          targetY = isUlt ? 2.18 : (cy + (frame.cinematic.kind === 'ko' ? 0.55 : 0.35));
          targetZ = Math.cos(orbitAng) * radius;
          targetFov = frame.cinematic.kind === 'phase2' ? 32 : isUlt ? 40 : 34;
        } else if (frame.koActive) {
          targetZ = Math.max(7.8, targetZ - 3.0);
          targetY -= 0.4;
          targetFov -= 4;
        } else if (frame.specialActive) {
          targetZ = Math.max(8.8, targetZ - 1.6);
        }
      }
    }

    if (!Number.isFinite(targetX)) targetX = 0;
    if (!Number.isFinite(targetY)) targetY = 2.1;
    if (!Number.isFinite(targetZ)) targetZ = 10.6;
    targetZ = Math.max(4.5, targetZ);
    if (!Number.isFinite(lookX)) lookX = 0;
    if (!Number.isFinite(lookY)) lookY = 1.46;

    const damp = frame.isSelect ? 16 : frame.cinematic && frame.cinematic.active ? 11.5 : frame.isMenu ? 3.2 : 7.5;
    this.camPos.x = THREE.MathUtils.damp(Number.isFinite(this.camPos.x) ? this.camPos.x : targetX, targetX, damp, dt);
    this.camPos.y = THREE.MathUtils.damp(Number.isFinite(this.camPos.y) ? this.camPos.y : targetY, targetY, damp, dt);
    this.camPos.z = THREE.MathUtils.damp(Number.isFinite(this.camPos.z) ? this.camPos.z : targetZ, targetZ, damp, dt);
    this.camLook.x = THREE.MathUtils.damp(Number.isFinite(this.camLook.x) ? this.camLook.x : lookX, lookX, damp, dt);
    this.camLook.y = THREE.MathUtils.damp(Number.isFinite(this.camLook.y) ? this.camLook.y : lookY, lookY, damp, dt);

    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
      this.camera.updateProjectionMatrix();
    }

    let shakeX = 0;
    let shakeY = 0;
    if (frame.shakeTrauma > 0.2 && frame.showLiveDuel) {
      const mag = Math.min(0.45, frame.shakeTrauma * 0.022);
      shakeX = (Math.random() - 0.5) * mag;
      shakeY = (Math.random() - 0.5) * mag;
    }

    this.camera.position.set(this.camPos.x + shakeX, this.camPos.y + shakeY, this.camPos.z);
    this.camera.lookAt(this.camLook.x, this.camLook.y, this.camLook.z);
  }

  private syncProjectiles(list: ProjectileSnapshot[], timeSec: number): void {
    const s = getWorldScale();
    for (let i = 0; i < MAX_PROJECTILES; i++) {
      const slot = this.projPool[i];
      if (i < list.length) {
        const p = list[i];
        if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) {
          slot.group.visible = false;
          continue;
        }
        slot.group.visible = true;
        slot.group.position.set(simToWorldX(p.x), simToWorldY(p.y), 0.1);
        const sc = Math.max(0.65, (p.radius || 22) * s * 2.1);
        const dir = p.vx >= 0 ? 1 : -1;
        slot.group.scale.set(
          p.kind === 'frost' ? sc * 1.9 : sc * 1.15,
          p.kind === 'frost' ? sc * 0.65 : sc,
          sc
        );
        if (p.kind === 'frost') {
          slot.coreMat.color.setHex(0xe0f2fe);
          slot.haloMat.color.setHex(0x38bdf8);
        } else if (p.kind === 'acid') {
          slot.coreMat.color.setHex(0xd9f99d);
          slot.haloMat.color.setHex(0x84cc16);
        } else if (p.kind === 'fire') {
          slot.coreMat.color.setHex(0xfef08a);
          slot.haloMat.color.setHex(0xf97316);
        } else {
          slot.coreMat.color.setHex(0xffffff);
          slot.haloMat.color.setHex(0x38bdf8);
        }
        slot.ring.rotation.set(timeSec * 8 * dir, timeSec * 5, 0);
      } else {
        slot.group.visible = false;
      }
    }
  }

  private syncShockwaves(list: ShockwaveSnapshot[]): void {
    const s = getWorldScale();
    for (let i = 0; i < MAX_SHOCKWAVES; i++) {
      const slot = this.shockPool[i];
      if (i < list.length) {
        const sw = list[i];
        const t = Math.max(0, sw.life / Math.max(1, sw.maxLife));
        slot.mesh.visible = true;
        slot.mesh.position.set(simToWorldX(sw.x), Math.max(0.06, simToWorldY(sw.y)), 0);
        const rad = Math.max(0.15, sw.radius * s);
        slot.mesh.scale.set(rad, rad, Math.max(0.3, t));
        slot.mat.color.set(sw.color);
        slot.mat.opacity = t * 0.88;
      } else {
        slot.mesh.visible = false;
      }
    }
  }

  private syncFlashes(list: ImpactFlashSnapshot[]): void {
    const s = getWorldScale();
    for (let i = 0; i < MAX_FLASHES; i++) {
      const slot = this.flashPool[i];
      if (i < list.length) {
        const fl = list[i];
        const t = Math.max(0, fl.life / Math.max(1, fl.maxLife));
        slot.group.visible = true;
        slot.group.position.set(simToWorldX(fl.x), simToWorldY(fl.y), 0.35);
        slot.group.lookAt(this.camera.position);
        slot.group.rotateZ(fl.angle || 0);
        const sc = Math.max(0.3, fl.radius * s * (1.25 - t * 0.35));
        slot.group.scale.set(sc, sc, 1);
        slot.matA.opacity = t;
        slot.matB.color.set(fl.color);
        slot.matB.opacity = t * 0.9;
      } else {
        slot.group.visible = false;
      }
    }
  }

  private syncAfterimages(list: AfterimageSnapshot[]): void {
    for (let i = 0; i < MAX_AFTERIMAGES; i++) {
      const slot = this.afterPool[i];
      if (i < list.length) {
        const a = list[i];
        slot.group.visible = true;
        slot.group.position.set(simToWorldX(a.x), Math.max(0, simToWorldY(a.y)), -0.05);
        slot.group.rotation.y = a.facing >= 0 ? Math.PI * 0.41 : -Math.PI * 0.41;
        const sc = (a.def?.height || 150) / 150;
        slot.group.scale.set(sc, sc, sc);
        slot.mat.color.set(a.def?.color || '#ef4444');
        slot.mat.opacity = Math.min(0.42, a.alpha * 0.45);
      } else {
        slot.group.visible = false;
      }
    }
  }

  private syncParticles(list: ParticleSnapshot[]): void {
    const s = getWorldScale();
    let pCount = 0;
    let sCount = 0;
    let dCount = 0;

    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) continue;
      const wx = simToWorldX(p.x);
      const wy = Math.max(0.04, simToWorldY(p.y));
      const t = Math.max(0.15, p.life / Math.max(1, p.maxLife));

      if (p.isSpark && sCount < MAX_PARTICLES) {
        const ang = Math.atan2(-p.vy, p.vx);
        const speed = Math.hypot(p.vx, p.vy);
        _vec3.set(wx, wy, 0.18);
        _euler.set(0, 0, ang);
        _quat.setFromEuler(_euler);
        _scale3.set(Math.max(0.4, speed * 0.16), Math.max(0.4, t * 1.1), 1);
        _mat4.compose(_vec3, _quat, _scale3);
        this.sparkInst.setMatrixAt(sCount, _mat4);
        _color.set(!p.color || p.color.startsWith('rgba') ? '#fbbf24' : p.color);
        this.sparkInst.setColorAt(sCount, _color);
        sCount++;
      } else if (p.isDebris && dCount < MAX_PARTICLES) {
        _vec3.set(wx, wy, (i % 5 - 2) * 0.08);
        _euler.set(p.rot || 0, (p.rot || 0) * 0.7, p.rot || 0);
        _quat.setFromEuler(_euler);
        const ds = Math.max(0.35, p.size * s * 9.5);
        _scale3.set(ds, ds * 0.85, ds);
        _mat4.compose(_vec3, _quat, _scale3);
        this.debrisInst.setMatrixAt(dCount, _mat4);
        _color.set(!p.color || p.color.startsWith('rgba') ? '#52525b' : p.color);
        this.debrisInst.setColorAt(dCount, _color);
        dCount++;
      } else if (pCount < MAX_PARTICLES) {
        _vec3.set(wx, wy, p.isBlood ? 0.14 : -0.05);
        _quat.identity();
        const sz = Math.max(0.22, p.size * s * (p.isSmoke || p.isMist ? 5.2 : 8.5) * (0.45 + 0.55 * t));
        _scale3.set(sz, sz, sz);
        _mat4.compose(_vec3, _quat, _scale3);
        this.particleInst.setMatrixAt(pCount, _mat4);
        if (p.color && p.color.startsWith('rgba')) {
          _color.set(p.isMist ? '#7f1d1d' : '#27272a');
        } else {
          _color.set(p.color || '#dc2626');
        }
        this.particleInst.setColorAt(pCount, _color);
        pCount++;
      }
    }

    this.particleInst.count = pCount;
    this.particleInst.instanceMatrix.needsUpdate = true;
    if (this.particleInst.instanceColor) this.particleInst.instanceColor.needsUpdate = true;

    this.sparkInst.count = sCount;
    this.sparkInst.instanceMatrix.needsUpdate = true;
    if (this.sparkInst.instanceColor) this.sparkInst.instanceColor.needsUpdate = true;

    this.debrisInst.count = dCount;
    this.debrisInst.instanceMatrix.needsUpdate = true;
    if (this.debrisInst.instanceColor) this.debrisInst.instanceColor.needsUpdate = true;
  }

  private syncHitboxes(list: HitboxSnapshot[]): void {
    const s = getWorldScale();
    for (let i = 0; i < MAX_HITBOXES; i++) {
      const slot = this.hitboxPool[i];
      if (i < list.length) {
        const b = list[i];
        slot.mesh.visible = true;
        const cx = simToWorldX(b.x + b.w * 0.5);
        const cy = simToWorldY(b.y + b.h * 0.5);
        slot.mesh.position.set(cx, cy, b.isAttack ? 0.25 : 0.15);
        slot.mesh.scale.set(Math.max(0.05, b.w * s), Math.max(0.05, b.h * s), 1);
        slot.mat.color.setHex(b.isAttack ? 0xef4444 : 0x38bdf8);
      } else {
        slot.mesh.visible = false;
      }
    }
  }

  /**
   * Software-WebGL safe frame pacing: on SwiftShader/llvmpipe, waits for GPU fenceSync
   * before scheduling the next frame so the main thread never gets starved by queued frames.
   */
  scheduleNextFrame(cb: FrameRequestCallback): void {
    if (this.disposed) return;
    if (!this.isSoftwareGl) {
      requestAnimationFrame(cb);
      return;
    }
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (gl && typeof gl.fenceSync === 'function') {
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (this.disposed) return;
        const status = sync ? gl.clientWaitSync(sync, 0, 0) : gl.ALREADY_SIGNALED;
        if (status === gl.ALREADY_SIGNALED || status === gl.CONDITION_SATISFIED || status === gl.WAIT_FAILED) {
          if (sync) gl.deleteSync(sync);
          requestAnimationFrame(cb);
        } else {
          this.pendingSyncTimer = window.setTimeout(poll, 16);
        }
      };
      poll();
    } else {
      this.pendingSyncTimer = window.setTimeout(() => requestAnimationFrame(cb), 16);
    }
  }

  dispose(): void {
    this.disposed = true;
    if (this.pendingSyncTimer !== null) {
      window.clearTimeout(this.pendingSyncTimer);
      this.pendingSyncTimer = null;
    }
    if (this.currentArena) disposeArena3D(this.currentArena);
    if (this.p1Rig) disposeFighterRig3D(this.p1Rig);
    if (this.p2Rig) disposeFighterRig3D(this.p2Rig);
    if (this.assist1Rig) disposeFighterRig3D(this.assist1Rig);
    if (this.assist2Rig) disposeFighterRig3D(this.assist2Rig);
    this.shadowTex.dispose();
    this.slashTex.dispose();
    this.pedTexLeft.dispose();
    this.pedTexRight.dispose();
    this.specialVfxPool.dispose();
    this.selectDisposables.forEach((d) => d.dispose());
    this.envRT.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
  }
}

// =========================================================================
// SHARED SINGLE-CONTEXT OFFSCREEN 3D PORTRAIT BAKER
// Renders all 16 roster cards + skins with ONE reused WebGL context (max 2 total!)
// =========================================================================
interface PortraitBakerState {
  renderer: THREE.WebGLRenderer;
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  pmrem: THREE.PMREMGenerator;
  envRT: THREE.WebGLRenderTarget;
  rimLight: THREE.PointLight;
  accentLight: THREE.PointLight;
  bgCanvas: HTMLCanvasElement;
  bgCtx: CanvasRenderingContext2D;
  bgTex: THREE.CanvasTexture;
  dummyTex: THREE.CanvasTexture;
  cache: Map<string, string>;
}

let portraitBaker: PortraitBakerState | null = null;

function ensurePortraitBaker(): PortraitBakerState {
  if (portraitBaker) return portraitBaker;

  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 216;
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    preserveDrawingBuffer: true,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(1);
  renderer.setSize(320, 216, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.14;
  renderer.shadowMap.enabled = false;

  const scene = new THREE.Scene();
  // Custom studio PMREM reflection environment for brushed steel & clearcoat armor
  const pmrem = new THREE.PMREMGenerator(renderer);
  const studioEnv = buildStudioEnvironmentScene();
  const envRT = pmrem.fromScene(studioEnv, 0.03);
  disposeTempScene(studioEnv);
  scene.environment = envRT.texture;
  if ('environmentIntensity' in scene) {
    (scene as THREE.Scene & { environmentIntensity: number }).environmentIntensity = 0.88;
  }

  const bgCanvas = document.createElement('canvas');
  bgCanvas.width = 320;
  bgCanvas.height = 216;
  const bgCtx = bgCanvas.getContext('2d')!;
  const bgTex = new THREE.CanvasTexture(bgCanvas);
  bgTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = bgTex;

  const hemi = new THREE.HemisphereLight(0xe0e7ff, 0x1e293b, 0.96);
  const key = new THREE.DirectionalLight(0xfff5e6, 2.55);
  key.position.set(2.4, 3.8, 4.6);
  const fill = new THREE.DirectionalLight(0x93c5fd, 1.12);
  fill.position.set(-3.2, 2.1, 2.6);
  const rimLight = new THREE.PointLight(0xef4444, 34, 12, 1.35);
  rimLight.position.set(-2.1, 2.65, -1.7);
  const accentLight = new THREE.PointLight(0xf59e0b, 24, 11, 1.35);
  accentLight.position.set(2.2, 2.35, -1.15);
  scene.add(hemi, key, fill, rimLight, accentLight);

  const camera = new THREE.PerspectiveCamera(33, 320 / 216, 0.1, 25);

  const dummyC = document.createElement('canvas');
  dummyC.width = 2;
  dummyC.height = 2;
  const dummyTex = new THREE.CanvasTexture(dummyC);

  portraitBaker = {
    renderer,
    scene,
    camera,
    pmrem,
    envRT,
    rimLight,
    accentLight,
    bgCanvas,
    bgCtx,
    bgTex,
    dummyTex,
    cache: new Map<string, string>()
  };
  return portraitBaker;
}

export function bakePortraitDataUrl(
  def: FighterDefLike,
  skinId: SkinId = 'classic',
  width = 320,
  height = 216
): string {
  const key = `v5:${def.id}:${skinId}:${width}x${height}`;
  const baker = ensurePortraitBaker();
  const cached = baker.cache.get(key);
  if (cached) return cached;

  if (baker.renderer.domElement.width !== width || baker.renderer.domElement.height !== height) {
    baker.renderer.setSize(width, height, false);
    baker.camera.aspect = width / height;
    baker.camera.updateProjectionMatrix();
  }

  const palette = resolveSkinPalette(def.color, def.accent, skinId);
  const ctx = baker.bgCtx;
  const bw = baker.bgCanvas.width;
  const bh = baker.bgCanvas.height;
  // Crisp radial studio spotlight backdrop with sharp dark edges so fighters pop off roster cards
  ctx.fillStyle = '#07090f';
  ctx.fillRect(0, 0, bw, bh);
  const grad = ctx.createRadialGradient(bw * 0.5, bh * 0.42, 8, bw * 0.5, bh * 0.48, bw * 0.68);
  grad.addColorStop(0, palette.accent + '88');
  grad.addColorStop(0.32, palette.color + '54');
  grad.addColorStop(0.7, '#111623');
  grad.addColorStop(1, '#07090f');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, bw, bh);
  // Crisp angled rim beam cutting behind the silhouette
  const beam = ctx.createLinearGradient(0, bh, bw * 0.7, 0);
  beam.addColorStop(0, 'rgba(255,255,255,0)');
  beam.addColorStop(0.45, 'rgba(255,255,255,0.085)');
  beam.addColorStop(0.55, 'rgba(255,255,255,0.025)');
  beam.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(0, bh);
  ctx.lineTo(bw * 0.3, 0);
  ctx.lineTo(bw * 0.62, 0);
  ctx.lineTo(bw * 0.28, bh);
  ctx.closePath();
  ctx.fill();
  baker.bgTex.needsUpdate = true;

  baker.rimLight.color.set(palette.accent);
  baker.accentLight.color.set(palette.color);

  const rig = createFighterRig3D(def, skinId, false, baker.dummyTex, baker.dummyTex);
  rig.root.position.set(0, 0, 0);
  // Dramatic 3/4 hero bust pose showing sculpted chest plates, pauldrons, weapons & eye flares
  rig.root.rotation.y = 0.48;
  rig.bodyPivot.position.y = -0.02;
  rig.torsoGroup.rotation.y = -0.26;
  rig.torsoGroup.rotation.x = 0.1;
  rig.headGroup.rotation.y = 0.26;
  rig.headGroup.rotation.x = 0.06;
  rig.leftArmPivot.rotation.x = -0.7;
  rig.leftArmPivot.rotation.z = -0.36;
  rig.leftForearmPivot.rotation.x = -0.94;
  rig.rightArmPivot.rotation.x = -0.84;
  rig.rightArmPivot.rotation.z = 0.36;
  rig.rightForearmPivot.rotation.x = -0.82;

  const hs = rig.heightScale;
  const wideSilhouette =
    def.id === 'valkyrie' ||
    def.id === 'ronin' ||
    def.id === 'grim' ||
    def.id === 'titan' ||
    def.id === 'nyx' ||
    def.id === 'kronos' ||
    def.id === 'inferno';
  baker.camera.position.set(0.36, 1.92 * hs, wideSilhouette ? 3.55 : 2.9);
  baker.camera.lookAt(0, 1.66 * hs, 0);

  baker.scene.add(rig.root);
  baker.renderer.render(baker.scene, baker.camera);
  const url = baker.renderer.domElement.toDataURL('image/png');
  baker.scene.remove(rig.root);
  disposeFighterRig3D(rig);

  baker.cache.set(key, url);
  return url;
}

export function disposePortraitBaker(): void {
  if (!portraitBaker) return;
  portraitBaker.bgTex.dispose();
  portraitBaker.dummyTex.dispose();
  portraitBaker.envRT.dispose();
  portraitBaker.pmrem.dispose();
  portraitBaker.cache.clear();
  portraitBaker.renderer.dispose();
  portraitBaker = null;
}

