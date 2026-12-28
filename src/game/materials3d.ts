import * as THREE from 'three';

export type ArenaId = 'pit' | 'foundry' | 'dock' | 'rooftop' | 'caldera' | 'citadel' | 'frostfall';

export interface ProceduralTextureSet {
  colorMap: THREE.CanvasTexture;
  roughnessMap?: THREE.CanvasTexture;
  bumpMap?: THREE.CanvasTexture;
  alphaMap?: THREE.CanvasTexture;
}

export function detectSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = ext
      ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '')
      : String(gl.getParameter(gl.RENDERER) || '');
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(name);
  } catch {
    return false;
  }
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function configureTexture(
  canvas: HTMLCanvasElement,
  isColor: boolean,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

export function createArenaFloorTextures(arenaId: ArenaId, maxAniso: number): ProceduralTextureSet {
  const size = 1024;
  const [cCol, gCol] = makeCanvas(size, size);
  const [cRough, gRough] = makeCanvas(size, size);
  const [cBump, gBump] = makeCanvas(size, size);

  // Richer high-contrast palette per arena
  const palettes: Record<ArenaId, { base: string; alt: string; line: string; accent: string; puddle: string; roughBase: number; roughWet: number }> = {
    pit: { base: '#252630', alt: '#1b1c24', line: '#424558', accent: '#ef4444', puddle: '#14151b', roughBase: 175, roughWet: 34 },
    foundry: { base: '#2c211d', alt: '#211815', line: '#523b30', accent: '#fb923c', puddle: '#18110f', roughBase: 165, roughWet: 48 },
    dock: { base: '#203142', alt: '#162330', line: '#41607a', accent: '#38bdf8', puddle: '#2b475e', roughBase: 145, roughWet: 22 },
    rooftop: { base: '#231f33', alt: '#191625', line: '#43395c', accent: '#c084fc', puddle: '#12101a', roughBase: 152, roughWet: 20 },
    caldera: { base: '#261714', alt: '#1c100e', line: '#57281e', accent: '#f97316', puddle: '#3a1408', roughBase: 182, roughWet: 42 },
    citadel: { base: '#1d2838', alt: '#141d29', line: '#3b5370', accent: '#38bdf8', puddle: '#122233', roughBase: 132, roughWet: 18 },
    frostfall: { base: '#151b24', alt: '#0e131b', line: '#2d3f52', accent: '#22d3ee', puddle: '#1e3a4c', roughBase: 118, roughWet: 14 }
  };
  const pal = palettes[arenaId];

  gCol.fillStyle = pal.base;
  gCol.fillRect(0, 0, size, size);
  gRough.fillStyle = `rgb(${pal.roughBase},${pal.roughBase},${pal.roughBase})`;
  gRough.fillRect(0, 0, size, size);
  gBump.fillStyle = 'rgb(140,140,140)';
  gBump.fillRect(0, 0, size, size);

  // Panel slab grid + carved bump seams + rivets
  const step = 128;
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      const alt = ((x / step) + (y / step)) % 2 === 0;
      gCol.fillStyle = alt ? pal.base : pal.alt;
      gCol.fillRect(x + 2, y + 2, step - 4, step - 4);
      gCol.strokeStyle = pal.line;
      gCol.lineWidth = 3;
      gCol.strokeRect(x + 1, y + 1, step - 2, step - 2);

      gBump.strokeStyle = 'rgb(30,30,30)';
      gBump.lineWidth = 5;
      gBump.strokeRect(x + 1, y + 1, step - 2, step - 2);

      gCol.fillStyle = 'rgba(255,255,255,0.12)';
      gBump.fillStyle = 'rgb(235,235,235)';
      const rOff = 10;
      [
        [x + rOff, y + rOff],
        [x + step - rOff, y + rOff],
        [x + rOff, y + step - rOff],
        [x + step - rOff, y + step - rOff]
      ].forEach(([rx, ry]) => {
        gCol.beginPath();
        gCol.arc(rx, ry, 2.4, 0, Math.PI * 2);
        gCol.fill();
        gBump.beginPath();
        gBump.arc(rx, ry, 3.0, 0, Math.PI * 2);
        gBump.fill();
      });

      // Subtle diamond-plate crosshatch in foundry/dock/frostfall
      if (arenaId === 'foundry' || arenaId === 'dock' || arenaId === 'frostfall') {
        gBump.fillStyle = 'rgb(185,185,185)';
        for (let dy = 24; dy < step - 16; dy += 28) {
          for (let dx = 24; dx < step - 16; dx += 28) {
            gBump.fillRect(x + dx, y + dy, 8, 3);
          }
        }
      }
    }
  }

  let seed = arenaId === 'pit' ? 101 : arenaId === 'foundry' ? 202 : arenaId === 'dock' ? 303 : arenaId === 'caldera' ? 505 : arenaId === 'citadel' ? 606 : arenaId === 'frostfall' ? 707 : 404;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  for (let i = 0; i < 4800; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const sz = 1 + rand() * 3.0;
    const bright = rand() > 0.5;
    gCol.fillStyle = bright ? 'rgba(255,255,255,0.055)' : 'rgba(0,0,0,0.18)';
    gCol.fillRect(px, py, sz, sz);
    gBump.fillStyle = bright ? 'rgba(205,205,205,0.22)' : 'rgba(80,80,80,0.22)';
    gBump.fillRect(px, py, sz, sz);
  }

  // Glossy wet puddles / ice sheen patches
  for (let i = 0; i < 20; i++) {
    const px = rand() * size;
    const py = rand() * size;
    const rx = 50 + rand() * 145;
    const ry = 35 + rand() * 98;
    const rg = gRough.createRadialGradient(px, py, 8, px, py, Math.max(rx, ry));
    rg.addColorStop(0, `rgb(${pal.roughWet},${pal.roughWet},${pal.roughWet})`);
    rg.addColorStop(1, `rgba(${pal.roughBase},${pal.roughBase},${pal.roughBase},0)`);
    gRough.fillStyle = rg;
    gRough.beginPath();
    gRough.ellipse(px, py, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    gRough.fill();

    gCol.fillStyle = arenaId === 'dock' || arenaId === 'frostfall' ? 'rgba(165,243,252,0.16)' : 'rgba(255,255,255,0.035)';
    gCol.beginPath();
    gCol.ellipse(px, py, rx * 0.85, ry * 0.85, rand() * Math.PI, 0, Math.PI * 2);
    gCol.fill();
  }

  // Surface cracks / magma fissures
  gCol.strokeStyle = arenaId === 'dock' || arenaId === 'citadel' || arenaId === 'frostfall' ? 'rgba(165,243,252,0.42)' : arenaId === 'foundry' || arenaId === 'caldera' ? 'rgba(251,146,60,0.42)' : 'rgba(0,0,0,0.36)';
  gCol.lineWidth = arenaId === 'foundry' || arenaId === 'caldera' ? 3.4 : 1.6;
  gBump.strokeStyle = 'rgb(20,20,20)';
  gBump.lineWidth = 2.6;
  for (let i = 0; i < 42; i++) {
    let cx = rand() * size;
    let cy = rand() * size;
    gCol.beginPath();
    gBump.beginPath();
    gCol.moveTo(cx, cy);
    gBump.moveTo(cx, cy);
    for (let s = 0; s < 4; s++) {
      cx += (rand() - 0.5) * 44;
      cy += (rand() - 0.5) * 44;
      gCol.lineTo(cx, cy);
      gBump.lineTo(cx, cy);
    }
    gCol.stroke();
    gBump.stroke();
  }

  // Crisp glowing center combat ring emblem
  const mid = size * 0.5;
  gCol.save();
  gCol.strokeStyle = pal.accent;
  gCol.globalAlpha = 0.8;
  gCol.lineWidth = 11;
  gCol.beginPath();
  gCol.arc(mid, mid, 270, 0, Math.PI * 2);
  gCol.stroke();

  gCol.globalAlpha = 0.48;
  gCol.lineWidth = 4;
  gCol.setLineDash([28, 16]);
  gCol.beginPath();
  gCol.arc(mid, mid, 306, 0, Math.PI * 2);
  gCol.stroke();
  gCol.setLineDash([]);

  gCol.globalAlpha = 0.52;
  gCol.lineWidth = 5;
  gCol.beginPath();
  gCol.moveTo(mid, 0);
  gCol.lineTo(mid, size);
  gCol.stroke();

  // Painted center Blood Circuit horned skull emblem
  gCol.globalAlpha = 0.36;
  gCol.fillStyle = pal.accent;
  // Swept horns
  gCol.beginPath();
  gCol.moveTo(mid - 58, mid - 58);
  gCol.lineTo(mid - 118, mid - 128);
  gCol.lineTo(mid - 66, mid - 98);
  gCol.lineTo(mid - 34, mid - 72);
  gCol.closePath();
  gCol.fill();
  gCol.beginPath();
  gCol.moveTo(mid + 58, mid - 58);
  gCol.lineTo(mid + 118, mid - 128);
  gCol.lineTo(mid + 66, mid - 98);
  gCol.lineTo(mid + 34, mid - 72);
  gCol.closePath();
  gCol.fill();
  // Spiked skull plate
  gCol.beginPath();
  gCol.moveTo(mid, mid - 98);
  gCol.lineTo(mid + 68, mid - 66);
  gCol.lineTo(mid + 86, mid - 6);
  gCol.lineTo(mid + 60, mid + 52);
  gCol.lineTo(mid, mid + 108);
  gCol.lineTo(mid - 60, mid + 52);
  gCol.lineTo(mid - 86, mid - 6);
  gCol.lineTo(mid - 68, mid - 66);
  gCol.closePath();
  gCol.fill();
  // Menacing dark slit eyes & fangs carved out
  gCol.fillStyle = '#09090d';
  gCol.globalAlpha = 0.56;
  gCol.beginPath();
  gCol.moveTo(mid - 58, mid - 24);
  gCol.lineTo(mid - 10, mid - 4);
  gCol.lineTo(mid - 18, mid + 10);
  gCol.lineTo(mid - 52, mid);
  gCol.closePath();
  gCol.fill();
  gCol.beginPath();
  gCol.moveTo(mid + 58, mid - 24);
  gCol.lineTo(mid + 10, mid - 4);
  gCol.lineTo(mid + 18, mid + 10);
  gCol.lineTo(mid + 52, mid);
  gCol.closePath();
  gCol.fill();
  // Nose slit
  gCol.beginPath();
  gCol.moveTo(mid, mid + 10);
  gCol.lineTo(mid + 13, mid + 38);
  gCol.lineTo(mid, mid + 30);
  gCol.lineTo(mid - 13, mid + 38);
  gCol.closePath();
  gCol.fill();
  // Battle slash scar across brow
  gCol.strokeStyle = '#fafafa';
  gCol.globalAlpha = 0.28;
  gCol.lineWidth = 7;
  gCol.beginPath();
  gCol.moveTo(mid + 18, mid - 86);
  gCol.lineTo(mid + 76, mid - 12);
  gCol.stroke();
  gCol.restore();

  // Hazard border stripes along front/back of combat lane
  const stripeH = 38;
  const drawStripes = (yPos: number) => {
    gCol.save();
    gCol.beginPath();
    gCol.rect(0, yPos, size, stripeH);
    gCol.clip();
    gCol.fillStyle = '#0c0c10';
    gCol.fillRect(0, yPos, size, stripeH);
    gCol.fillStyle = pal.accent;
    gCol.globalAlpha = 0.68;
    for (let sx = -size; sx < size * 2; sx += 44) {
      gCol.beginPath();
      gCol.moveTo(sx, yPos + stripeH);
      gCol.lineTo(sx + 20, yPos + stripeH);
      gCol.lineTo(sx + 40, yPos);
      gCol.lineTo(sx + 20, yPos);
      gCol.closePath();
      gCol.fill();
    }
    gCol.restore();
  };
  drawStripes(74);
  drawStripes(size - 74 - stripeH);

  return {
    colorMap: configureTexture(cCol, true, maxAniso),
    roughnessMap: configureTexture(cRough, false, maxAniso),
    bumpMap: configureTexture(cBump, false, maxAniso)
  };
}

export function createPedestalRingTexture(colorHex: string): THREE.CanvasTexture {
  const size = 256;
  const [c, g] = makeCanvas(size, size);
  g.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;
  const rg = g.createRadialGradient(cx, cy, 18, cx, cy, 122);
  rg.addColorStop(0, `${colorHex}44`);
  rg.addColorStop(0.55, `${colorHex}22`);
  rg.addColorStop(0.78, `${colorHex}dd`);
  rg.addColorStop(0.88, `${colorHex}44`);
  rg.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = rg;
  g.fillRect(0, 0, size, size);

  g.strokeStyle = '#ffffff';
  g.lineWidth = 4;
  g.globalAlpha = 0.72;
  g.beginPath();
  g.arc(cx, cy, 98, 0, Math.PI * 2);
  g.stroke();

  g.strokeStyle = colorHex;
  g.lineWidth = 5;
  g.setLineDash([18, 12]);
  g.globalAlpha = 0.9;
  g.beginPath();
  g.arc(cx, cy, 112, 0, Math.PI * 2);
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createNeonBillboardTexture(label: string, sub: string, accentHex: string, maxAniso: number): THREE.CanvasTexture {
  const [c, g] = makeCanvas(512, 256);
  g.fillStyle = '#090714';
  g.fillRect(0, 0, 512, 256);
  g.strokeStyle = accentHex;
  g.lineWidth = 10;
  g.strokeRect(12, 12, 488, 232);
  g.fillStyle = accentHex;
  g.globalAlpha = 0.16;
  g.fillRect(16, 16, 480, 224);
  g.globalAlpha = 1;
  g.font = '900 84px "Barlow Condensed", "Impact", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = '#f8fafc';
  g.fillText(label, 256, 108, 448);
  g.font = '800 30px "JetBrains Mono", monospace';
  g.fillStyle = accentHex;
  g.fillText(sub, 256, 182);
  return configureTexture(c, true, maxAniso);
}

export function createOuterGroundTexture(arenaId: ArenaId, maxAniso: number): THREE.CanvasTexture {
  const size = 256;
  const [c, g] = makeCanvas(size, size);
  const bg = arenaId === 'foundry' || arenaId === 'caldera' ? '#1c0f09' : arenaId === 'dock' ? '#0b1826' : arenaId === 'citadel' ? '#0b1524' : arenaId === 'frostfall' ? '#070d14' : arenaId === 'rooftop' ? '#0f0d18' : '#111117';
  const line = arenaId === 'foundry' || arenaId === 'caldera' ? '#f97316' : arenaId === 'dock' || arenaId === 'citadel' || arenaId === 'frostfall' ? '#22d3ee' : arenaId === 'rooftop' ? '#4c1d95' : '#272732';
  g.fillStyle = bg;
  g.fillRect(0, 0, size, size);

  if (arenaId === 'dock' || arenaId === 'citadel' || arenaId === 'frostfall') {
    // Ocean wave / drifting storm cloud / cryo floor panel seams
    g.strokeStyle = arenaId === 'frostfall' ? 'rgba(34,211,238,0.22)' : arenaId === 'citadel' ? 'rgba(125,211,252,0.16)' : 'rgba(56,189,248,0.18)';
    g.lineWidth = arenaId === 'frostfall' ? 3 : 2;
    for (let y = 16; y < size; y += 28) {
      g.beginPath();
      g.moveTo(0, y);
      for (let x = 0; x <= size; x += 32) {
        g.lineTo(x, y + (arenaId === 'frostfall' ? 0 : Math.sin(x * 0.05 + y) * 5));
      }
      g.stroke();
    }
    if (arenaId === 'frostfall') {
      g.strokeStyle = 'rgba(148,163,184,0.14)';
      g.lineWidth = 2;
      for (let x = 32; x < size; x += 64) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, size);
        g.stroke();
      }
    }
  } else if (arenaId === 'foundry' || arenaId === 'caldera') {
    // Glowing slag / magma veins
    g.strokeStyle = line;
    g.lineWidth = arenaId === 'caldera' ? 9 : 6;
    g.globalAlpha = arenaId === 'caldera' ? 0.72 : 0.55;
    for (let i = 0; i < 4; i++) {
      g.beginPath();
      g.moveTo(0, i * 64 + 16);
      g.bezierCurveTo(64, i * 64 + 48, 192, i * 64 - 8, 256, i * 64 + 16);
      g.stroke();
    }
  } else {
    g.strokeStyle = line;
    g.lineWidth = 2;
    g.globalAlpha = 0.45;
    for (let i = 0; i <= size; i += 64) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(i, size);
      g.stroke();
      g.beginPath();
      g.moveTo(0, i);
      g.lineTo(size, i);
      g.stroke();
    }
  }
  return configureTexture(c, true, maxAniso, 8, 8);
}

export function createChainLinkTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 128;
  const [c, g] = makeCanvas(size, size);
  g.clearRect(0, 0, size, size);
  g.strokeStyle = '#9ca3af';
  g.lineWidth = 4;
  for (let i = -size; i < size * 2; i += 32) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + size, size);
    g.stroke();
    g.beginPath();
    g.moveTo(i + size, 0);
    g.lineTo(i, size);
    g.stroke();
  }
  const tex = configureTexture(c, true, maxAniso, 6, 3);
  return tex;
}

export function createSignTexture(text: string, accentHex: string, maxAniso: number): THREE.CanvasTexture {
  const [c, g] = makeCanvas(1024, 192);
  g.fillStyle = '#07080d';
  g.fillRect(0, 0, 1024, 192);

  // Brushed dark titanium faceplate with horizontal grain
  const grad = g.createLinearGradient(0, 0, 0, 192);
  grad.addColorStop(0, '#232633');
  grad.addColorStop(0.45, '#0e1018');
  grad.addColorStop(1, '#1a1d28');
  g.fillStyle = grad;
  g.fillRect(8, 8, 1008, 176);

  // Subtle horizontal brushed sheen lines
  g.fillStyle = 'rgba(255,255,255,0.03)';
  for (let y = 12; y < 180; y += 4) {
    if (y % 8 === 0) g.fillRect(10, y, 1004, 1);
  }

  // Sharp beveled metallic border & corner rivets
  g.strokeStyle = '#475569';
  g.lineWidth = 4;
  g.strokeRect(10, 10, 1004, 172);
  g.strokeStyle = accentHex;
  g.lineWidth = 6;
  g.strokeRect(18, 18, 988, 156);

  // Corner accent bars & brushed bolts
  g.fillStyle = accentHex;
  g.fillRect(36, 40, 10, 112);
  g.fillRect(978, 40, 10, 112);
  g.fillStyle = '#94a3b8';
  [
    [32, 32], [992, 32], [32, 160], [992, 160]
  ].forEach(([rx, ry]) => {
    g.beginPath(); g.arc(rx, ry, 5, 0, Math.PI * 2); g.fill();
  });

  // Razor-sharp extruded metallic typography (no blurry double-offset ghost!)
  g.font = '900 88px "Barlow Condensed", "Impact", "Arial Narrow", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = 'rgba(0,0,0,0.65)';
  g.fillText(text, 512, 104);
  const tGrad = g.createLinearGradient(0, 56, 0, 138);
  tGrad.addColorStop(0, '#ffffff');
  tGrad.addColorStop(0.55, '#e2e8f0');
  tGrad.addColorStop(1, '#94a3b8');
  g.fillStyle = tGrad;
  g.fillText(text, 512, 98);

  return configureTexture(c, true, maxAniso);
}

/**
 * Custom GLSL volumetric spotlight cone shader: eliminates hard triangle edges
 * with smooth Fresnel rim falloff, vertical height dissipation, and soft dust shimmer.
 */
export function createVolumetricConeMaterial(colorHex: number | string, opacity = 0.22): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uOpacity: { value: opacity },
      uTime: { value: 0 }
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      void main() {
        vec3 vDir = normalize(vViewPos);
        float fresnel = abs(dot(normalize(vNormalView), vDir));
        float edgeFade = pow(max(fresnel, 0.0001), 1.85);
        float verticalFade = smoothstep(0.0, 0.28, vUv.y) * (1.0 - smoothstep(0.55, 1.0, vUv.y));
        float beamTop = pow(max(vUv.y, 0.0001), 1.4) * 0.85 + 0.15;
        float shimmer = 0.9 + 0.1 * sin(vUv.y * 18.0 - uTime * 1.4 + vUv.x * 6.2831);
        float alpha = uOpacity * edgeFade * verticalFade * beamTop * shimmer;
        gl_FragColor = vec4(uColor * (0.9 + beamTop * 0.45), alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide
  });
}

/**
 * Custom procedural HDR-style studio reflection scene baked with PMREMGenerator
 * so brushed steel, dark armor, chrome blades, and gold trim catch razor-sharp specular highlights.
 */
export function buildStudioEnvironmentScene(): THREE.Scene {
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x0c0f18);

  // Overhead warm-white main cinema softbox
  const topBox = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 10),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(4.2, 3.85, 3.4), side: THREE.DoubleSide })
  );
  topBox.position.set(0, 9, 2);
  topBox.rotation.x = Math.PI * 0.5;
  envScene.add(topBox);

  // Secondary crisp front-key softbox strip (brings out sculpted pecs, brows, blades)
  const frontStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 4.5),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(3.1, 2.95, 2.8), side: THREE.DoubleSide })
  );
  frontStrip.position.set(2, 3.5, 11);
  frontStrip.lookAt(0, 1.5, 0);
  envScene.add(frontStrip);

  // Cool sky-cyan rim reflector panel on left
  const leftRim = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.95, 1.85, 3.2), side: THREE.DoubleSide })
  );
  leftRim.position.set(-10, 4, -4);
  leftRim.lookAt(0, 1.5, 0);
  envScene.add(leftRim);

  // Warm amber-crimson rim reflector panel on right
  const rightRim = new THREE.Mesh(
    new THREE.PlaneGeometry(8, 12),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(3.1, 1.25, 0.72), side: THREE.DoubleSide })
  );
  rightRim.position.set(10, 4, -4);
  rightRim.lookAt(0, 1.5, 0);
  envScene.add(rightRim);

  // Subtle upward cool bounce floor so undersides of jaws, boots & weapons stay legible
  const floorBounce = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(0.42, 0.46, 0.58), side: THREE.DoubleSide })
  );
  floorBounce.position.set(0, -5, 0);
  floorBounce.rotation.x = -Math.PI * 0.5;
  envScene.add(floorBounce);

  return envScene;
}

export function createSkylineWindowTexture(accentHex: string, maxAniso: number): THREE.CanvasTexture {
  const [c, g] = makeCanvas(256, 512);
  g.fillStyle = '#090812';
  g.fillRect(0, 0, 256, 512);

  let seed = 777;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  for (let y = 18; y < 494; y += 22) {
    for (let x = 16; x < 240; x += 24) {
      const r = rand();
      if (r < 0.36) continue;
      if (r > 0.9) g.fillStyle = accentHex;
      else if (r > 0.72) g.fillStyle = '#fef3c7';
      else g.fillStyle = '#334155';
      g.globalAlpha = r > 0.72 ? 0.9 : 0.42;
      g.fillRect(x, y, 14, 11);
    }
  }
  return configureTexture(c, true, maxAniso);
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const [c, g] = makeCanvas(size, size);
  const grad = g.createRadialGradient(size / 2, size / 2, 6, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
  grad.addColorStop(0.5, 'rgba(0, 0, 0, 0.40)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function createSlashArcTexture(): THREE.CanvasTexture {
  const [c, g] = makeCanvas(256, 128);
  g.clearRect(0, 0, 256, 128);
  const grad = g.createLinearGradient(0, 0, 256, 0);
  grad.addColorStop(0, 'rgba(255,255,255,0)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.45)');
  grad.addColorStop(0.75, 'rgba(255,255,255,0.92)');
  grad.addColorStop(1, 'rgba(255,255,255,1)');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(128, 130, 118, Math.PI * 1.05, Math.PI * 1.95);
  g.arc(128, 136, 76, Math.PI * 1.95, Math.PI * 1.05, true);
  g.closePath();
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function createHazardStripeTexture(accentHex: string, maxAniso: number): THREE.CanvasTexture {
  const [c, g] = makeCanvas(256, 256);
  g.fillStyle = '#09090d';
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = accentHex;
  for (let i = -256; i < 512; i += 48) {
    g.beginPath();
    g.moveTo(i, 256);
    g.lineTo(i + 24, 256);
    g.lineTo(i + 152, 0);
    g.lineTo(i + 128, 0);
    g.closePath();
    g.fill();
  }
  return configureTexture(c, true, maxAniso, 1, 2);
}

export function createCrackDecalTexture(): THREE.CanvasTexture {
  const size = 256;
  const [c, g] = makeCanvas(size, size);
  g.clearRect(0, 0, size, size);
  g.strokeStyle = 'rgba(10, 10, 14, 0.92)';
  g.lineCap = 'round';
  const cx = size / 2;
  const cy = size / 2;
  for (let i = 0; i < 9; i++) {
    const baseAng = (i / 9) * Math.PI * 2 + (i % 2) * 0.2;
    let x = cx;
    let y = cy;
    g.lineWidth = 4.2;
    g.beginPath();
    g.moveTo(x, y);
    for (let s = 1; s <= 4; s++) {
      const a = baseAng + (s % 2 === 0 ? 0.16 : -0.14);
      x += Math.cos(a) * (20 + (s * 4));
      y += Math.sin(a) * (20 + (s * 4));
      g.lineTo(x, y);
    }
    g.stroke();
  }
  const grad = g.createRadialGradient(cx, cy, 4, cx, cy, 52);
  grad.addColorStop(0, 'rgba(0,0,0,0.68)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.beginPath();
  g.arc(cx, cy, 52, 0, Math.PI * 2);
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export function createStainDecalTexture(): THREE.CanvasTexture {
  const size = 128;
  const [c, g] = makeCanvas(size, size);
  g.clearRect(0, 0, size, size);
  const grad = g.createRadialGradient(64, 64, 8, 64, 64, 58);
  grad.addColorStop(0, 'rgba(120, 12, 16, 0.88)');
  grad.addColorStop(0.65, 'rgba(85, 8, 12, 0.56)');
  grad.addColorStop(1, 'rgba(60, 4, 8, 0)');
  g.fillStyle = grad;
  g.beginPath();
  g.ellipse(64, 64, 56, 44, 0.2, 0, Math.PI * 2);
  g.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

export interface FighterPBRTextureLibrary {
  metalMap: THREE.CanvasTexture;
  metalRough: THREE.CanvasTexture;
  metalBump: THREE.CanvasTexture;
  armorMap: THREE.CanvasTexture;
  armorRough: THREE.CanvasTexture;
  armorBump: THREE.CanvasTexture;
  clothMap: THREE.CanvasTexture;
  clothBump: THREE.CanvasTexture;
  skinMap: THREE.CanvasTexture;
  skinBump: THREE.CanvasTexture;
  veinEmissive: THREE.CanvasTexture;
  scarEmissive: THREE.CanvasTexture;
  glowSprite: THREE.CanvasTexture;
  wispSprite: THREE.CanvasTexture;
}

let cachedFighterPBR: FighterPBRTextureLibrary | null = null;

function seededRand(seedInit: number): () => number {
  let s = seedInit >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeRepeatTex(canvas: HTMLCanvasElement, isColor: boolean, rx = 1, ry = 1): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Shared 512x512 procedural PBR texture library reused across all 16 fighters and the
 * offscreen portrait baker — zero external files and crisp close-up material fidelity.
 */
export function getFighterPBRTextures(): FighterPBRTextureLibrary {
  if (cachedFighterPBR) return cachedFighterPBR;

  const size = 512;

  // 1. Forged Damascus / Brushed & Scratched Battle-Worn Blade Steel
  const [mCol, gmC] = makeCanvas(size, size);
  const [mRgh, gmR] = makeCanvas(size, size);
  const [mBmp, gmB] = makeCanvas(size, size);
  const randM = seededRand(9101);
  gmC.fillStyle = '#d4dbe4';
  gmC.fillRect(0, 0, size, size);
  gmR.fillStyle = 'rgb(52,52,52)';
  gmR.fillRect(0, 0, size, size);
  gmB.fillStyle = 'rgb(128,128,128)';
  gmB.fillRect(0, 0, size, size);

  // Subtle Damascus wave banding
  for (let y = 0; y < size; y += 10) {
    gmC.strokeStyle = y % 20 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(24,32,44,0.09)';
    gmC.lineWidth = 3.5;
    gmC.beginPath();
    for (let x = 0; x <= size; x += 24) {
      const yy = y + Math.sin(x * 0.035 + y * 0.04) * 7;
      if (x === 0) gmC.moveTo(x, yy);
      else gmC.lineTo(x, yy);
    }
    gmC.stroke();
  }
  // Fine brushed directional steel grain
  for (let i = 0; i < 820; i++) {
    const x = randM() * size;
    const w = 0.8 + randM() * 1.8;
    const b = randM() > 0.5;
    gmC.fillStyle = b ? 'rgba(255,255,255,0.09)' : 'rgba(18,22,30,0.08)';
    gmC.fillRect(x, 0, w, size);
    gmR.fillStyle = b ? 'rgba(28,28,28,0.35)' : 'rgba(110,110,110,0.32)';
    gmR.fillRect(x, 0, w, size);
    gmB.fillStyle = b ? 'rgba(165,165,165,0.25)' : 'rgba(95,95,95,0.25)';
    gmB.fillRect(x, 0, w, size);
  }
  // Crisp combat nicks & angled steel scratches
  for (let i = 0; i < 75; i++) {
    const x = randM() * size;
    const y = randM() * size;
    const len = 24 + randM() * 110;
    const ang = (randM() - 0.5) * Math.PI;
    const ex = x + Math.cos(ang) * len;
    const ey = y + Math.sin(ang) * len;
    gmC.strokeStyle = randM() > 0.35 ? 'rgba(255,255,255,0.45)' : 'rgba(18,20,26,0.38)';
    gmC.lineWidth = 1.0 + randM() * 1.3;
    gmC.beginPath(); gmC.moveTo(x, y); gmC.lineTo(ex, ey); gmC.stroke();
    gmR.strokeStyle = 'rgba(18,18,18,0.75)';
    gmR.lineWidth = 1.8;
    gmR.beginPath(); gmR.moveTo(x, y); gmR.lineTo(ex, ey); gmR.stroke();
    gmB.strokeStyle = 'rgb(42,42,42)';
    gmB.lineWidth = 2.0;
    gmB.beginPath(); gmB.moveTo(x, y); gmB.lineTo(ex, ey); gmB.stroke();
  }

  // 2. Forged Composite Carbon-Titanium Armor (crisp hex micro-weave + panel seams + edge wear)
  const [aCol, gaC] = makeCanvas(size, size);
  const [aRgh, gaR] = makeCanvas(size, size);
  const [aBmp, gaB] = makeCanvas(size, size);
  const randA = seededRand(4207);
  gaC.fillStyle = '#dcdce2';
  gaC.fillRect(0, 0, size, size);
  gaR.fillStyle = 'rgb(96,96,96)';
  gaR.fillRect(0, 0, size, size);
  gaB.fillStyle = 'rgb(128,128,128)';
  gaB.fillRect(0, 0, size, size);

  const cell = 24;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const ox = (y / cell) % 2 === 0 ? 0 : cell * 0.5;
      gaC.strokeStyle = 'rgba(0,0,0,0.16)';
      gaC.lineWidth = 1.5;
      gaC.strokeRect(x + ox - cell * 0.5, y, cell - 2, cell - 2);
      const tone = 112 + Math.floor(randA() * 34);
      gaB.fillStyle = `rgb(${tone},${tone},${tone})`;
      gaB.fillRect(x + ox - cell * 0.5 + 2, y + 2, cell - 4, cell - 4);
      gaC.fillStyle = randA() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.1)';
      gaC.fillRect(x + ox - cell * 0.5 + 2, y + 2, cell - 4, cell - 4);
    }
  }
  // Machined bevel panel seams + tiny corner rivets
  [128, 256, 384].forEach((p) => {
    gaC.strokeStyle = 'rgba(0,0,0,0.38)';
    gaC.lineWidth = 3;
    gaC.beginPath(); gaC.moveTo(0, p); gaC.lineTo(size, p); gaC.stroke();
    gaC.strokeStyle = 'rgba(255,255,255,0.22)';
    gaC.lineWidth = 1.5;
    gaC.beginPath(); gaC.moveTo(0, p + 3); gaC.lineTo(size, p + 3); gaC.stroke();
    gaB.strokeStyle = 'rgb(28,28,28)';
    gaB.lineWidth = 4;
    gaB.beginPath(); gaB.moveTo(0, p); gaB.lineTo(size, p); gaB.stroke();
  });
  for (let i = 0; i < 64; i++) {
    const x = randA() * size;
    const y = randA() * size;
    const len = 18 + randA() * 80;
    const ang = (randA() - 0.5) * Math.PI;
    gaC.strokeStyle = 'rgba(255,255,255,0.36)';
    gaC.lineWidth = 1.4;
    gaC.beginPath(); gaC.moveTo(x, y); gaC.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); gaC.stroke();
    gaR.strokeStyle = 'rgba(24,24,24,0.85)';
    gaR.lineWidth = 2.2;
    gaR.beginPath(); gaR.moveTo(x, y); gaR.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len); gaR.stroke();
  }

  // 3. Ballistic Woven Combat Cloth / Stitched Tactical Leather
  const [cCol, gcC] = makeCanvas(size, size);
  const [cBmp, gcB] = makeCanvas(size, size);
  const randC = seededRand(3113);
  gcC.fillStyle = '#dcdce2';
  gcC.fillRect(0, 0, size, size);
  gcB.fillStyle = 'rgb(122,122,122)';
  gcB.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 8) {
    for (let x = 0; x < size; x += 8) {
      const checker = ((x / 8) + (y / 8)) % 2 === 0;
      gcC.fillStyle = checker ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.14)';
      gcC.fillRect(x, y, 7, 7);
      gcB.fillStyle = checker ? 'rgb(185,185,185)' : 'rgb(75,75,75)';
      gcB.fillRect(x, y, 7, 7);
    }
  }
  for (let i = 0; i < 24; i++) {
    const py = randC() * size;
    const grad = gcB.createLinearGradient(0, py - 14, 0, py + 14);
    grad.addColorStop(0, 'rgba(128,128,128,0)');
    grad.addColorStop(0.5, 'rgba(42,42,42,0.45)');
    grad.addColorStop(1, 'rgba(128,128,128,0)');
    gcB.fillStyle = grad;
    gcB.fillRect(0, py - 14, size, 28);
    gcC.fillStyle = 'rgba(0,0,0,0.08)';
    gcC.fillRect(0, py - 3, size, 6);
  }

  // 4. Sculpted Muscular Skin & Subtle Pores + Healed Battle Scars
  const [sCol, gsC] = makeCanvas(size, size);
  const [sBmp, gsB] = makeCanvas(size, size);
  const randS = seededRand(7741);
  gsC.fillStyle = '#ece6e2';
  gsC.fillRect(0, 0, size, size);
  gsB.fillStyle = 'rgb(128,128,128)';
  gsB.fillRect(0, 0, size, size);
  for (let i = 0; i < 420; i++) {
    const px = randS() * size;
    const py = randS() * size;
    gsC.fillStyle = randS() > 0.5 ? 'rgba(255,235,220,0.08)' : 'rgba(68,30,22,0.10)';
    gsC.fillRect(px, py, 3 + randS() * 8, 18 + randS() * 44);
    gsB.fillStyle = randS() > 0.5 ? 'rgba(155,155,155,0.20)' : 'rgba(98,98,98,0.20)';
    gsB.fillRect(px, py, 2 + randS() * 5, 16 + randS() * 38);
  }
  for (let i = 0; i < 8; i++) {
    const sx = 48 + randS() * (size - 96);
    const sy = 48 + randS() * (size - 96);
    const ang = -0.6 + randS() * 1.2;
    const len = 48 + randS() * 84;
    gsC.strokeStyle = 'rgba(120,44,38,0.38)';
    gsC.lineWidth = 3.2;
    gsC.beginPath(); gsC.moveTo(sx, sy); gsC.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len); gsC.stroke();
    gsB.strokeStyle = 'rgb(44,44,44)';
    gsB.lineWidth = 3.6;
    gsB.beginPath(); gsB.moveTo(sx, sy); gsB.lineTo(sx + Math.cos(ang) * len, sy + Math.sin(ang) * len); gsB.stroke();
  }

  // 5. Fine Glowing Energy Vein / Armor Fracture Emissive Map
  const [vEm, gvE] = makeCanvas(size, size);
  const randV = seededRand(6609);
  gvE.fillStyle = '#000000';
  gvE.fillRect(0, 0, size, size);
  for (let b = 0; b < 16; b++) {
    let x = size * (0.2 + randV() * 0.6);
    let y = size * (0.15 + randV() * 0.7);
    let ang = randV() * Math.PI * 2;
    gvE.strokeStyle = '#ffffff';
    gvE.lineWidth = 3.6;
    gvE.lineCap = 'round';
    gvE.beginPath();
    gvE.moveTo(x, y);
    for (let s = 0; s < 7; s++) {
      ang += (randV() - 0.5) * 1.1;
      x += Math.cos(ang) * (22 + randV() * 28);
      y += Math.sin(ang) * (22 + randV() * 28);
      gvE.lineTo(x, y);
      if (randV() > 0.5) {
        gvE.save();
        gvE.lineWidth = 1.8;
        const ba = ang + (randV() > 0.5 ? 0.75 : -0.75);
        gvE.lineTo(x + Math.cos(ba) * 28, y + Math.sin(ba) * 28);
        gvE.restore();
        gvE.moveTo(x, y);
      }
    }
    gvE.stroke();
  }
  gvE.globalAlpha = 0.5;
  gvE.filter = 'blur(4px)';
  gvE.drawImage(vEm, 0, 0);
  gvE.filter = 'none';
  gvE.globalAlpha = 1;

  // 6. Gritty jagged asymmetric glowing chest battle-scar slash
  const [scEm, gscE] = makeCanvas(size, size);
  gscE.fillStyle = '#000000';
  gscE.fillRect(0, 0, size, size);
  gscE.strokeStyle = '#ffffff';
  gscE.lineCap = 'round';
  gscE.lineJoin = 'round';
  gscE.lineWidth = 5.5;
  gscE.beginPath();
  gscE.moveTo(112, 124);
  gscE.lineTo(188, 216);
  gscE.lineTo(236, 252);
  gscE.lineTo(308, 336);
  gscE.lineTo(376, 404);
  gscE.stroke();
  gscE.lineWidth = 2.8;
  gscE.beginPath();
  gscE.moveTo(184, 108);
  gscE.lineTo(264, 196);
  gscE.lineTo(332, 268);
  gscE.stroke();
  gscE.globalAlpha = 0.45;
  gscE.filter = 'blur(6px)';
  gscE.drawImage(scEm, 0, 0);
  gscE.filter = 'none';
  gscE.globalAlpha = 1;

  // 7. Crisp Tight Anamorphic Eye/Core Flare Sprite
  const [glC, ggl] = makeCanvas(128, 128);
  const gRad = ggl.createRadialGradient(64, 64, 1, 64, 64, 48);
  gRad.addColorStop(0, 'rgba(255,255,255,1)');
  gRad.addColorStop(0.24, 'rgba(255,255,255,0.75)');
  gRad.addColorStop(0.62, 'rgba(255,255,255,0.12)');
  gRad.addColorStop(1, 'rgba(255,255,255,0)');
  ggl.fillStyle = gRad;
  ggl.fillRect(0, 0, 128, 128);
  const streak = ggl.createLinearGradient(0, 64, 128, 64);
  streak.addColorStop(0, 'rgba(255,255,255,0)');
  streak.addColorStop(0.5, 'rgba(255,255,255,0.85)');
  streak.addColorStop(1, 'rgba(255,255,255,0)');
  ggl.fillStyle = streak;
  ggl.fillRect(0, 61, 128, 6);

  // 8. Soft Wispy Smoke / Ember Aura Sprite
  const [wpC, gwp] = makeCanvas(128, 128);
  const wRad = gwp.createRadialGradient(64, 64, 3, 64, 64, 58);
  wRad.addColorStop(0, 'rgba(255,255,255,0.88)');
  wRad.addColorStop(0.4, 'rgba(255,255,255,0.32)');
  wRad.addColorStop(1, 'rgba(255,255,255,0)');
  gwp.fillStyle = wRad;
  gwp.fillRect(0, 0, 128, 128);

  cachedFighterPBR = {
    metalMap: makeRepeatTex(mCol, true),
    metalRough: makeRepeatTex(mRgh, false),
    metalBump: makeRepeatTex(mBmp, false),
    armorMap: makeRepeatTex(aCol, true),
    armorRough: makeRepeatTex(aRgh, false),
    armorBump: makeRepeatTex(aBmp, false),
    clothMap: makeRepeatTex(cCol, true, 1.5, 1.5),
    clothBump: makeRepeatTex(cBmp, false, 1.5, 1.5),
    skinMap: makeRepeatTex(sCol, true),
    skinBump: makeRepeatTex(sBmp, false),
    veinEmissive: makeRepeatTex(vEm, false),
    scarEmissive: makeRepeatTex(scEm, false),
    glowSprite: new THREE.CanvasTexture(glC),
    wispSprite: new THREE.CanvasTexture(wpC)
  };
  return cachedFighterPBR;
}

