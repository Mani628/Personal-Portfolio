import * as THREE from 'three';

export interface ChessTextureSet {
  lightSquareMap: THREE.CanvasTexture;
  darkSquareMap: THREE.CanvasTexture;
  squareRoughnessMap: THREE.CanvasTexture;
  squareBumpMap: THREE.CanvasTexture;
  brassFrameMap: THREE.CanvasTexture;
  brassRoughnessMap: THREE.CanvasTexture;
  contactShadowMap: THREE.CanvasTexture;
  particleGlowMap: THREE.CanvasTexture;
  impactCrackMap: THREE.CanvasTexture;
  dispose: () => void;
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function createMarbleCanvas(
  size: number,
  baseColor: string,
  veinColor: string,
  accentColor: string,
  seed: number
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(seed);

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);

  // Subtle broad mineral clouds
  for (let i = 0; i < 28; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const r = (0.18 + rand() * 0.34) * size;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    grad.addColorStop(0, accentColor);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  // Organic diagonal marble veins
  ctx.lineCap = 'round';
  for (let v = 0; v < 22; v++) {
    ctx.beginPath();
    let x = rand() * size * 1.2 - size * 0.1;
    let y = rand() * size * 1.2 - size * 0.1;
    ctx.moveTo(x, y);
    const segs = 12 + Math.floor(rand() * 10);
    const baseAngle = Math.PI * 0.22 + (rand() - 0.5) * 0.45;
    for (let s = 0; s < segs; s++) {
      const ang = baseAngle + (rand() - 0.5) * 0.72;
      const step = 14 + rand() * 24;
      x += Math.cos(ang) * step;
      y += Math.sin(ang) * step;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = veinColor;
    ctx.globalAlpha = 0.08 + rand() * 0.24;
    ctx.lineWidth = 0.8 + rand() * 2.8;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Fine mineral grain speckles
  for (let i = 0; i < 1600; i++) {
    const gx = rand() * size;
    const gy = rand() * size;
    const sz = 0.6 + rand() * 1.4;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(gx, gy, sz, sz);
  }

  return canvas;
}

function createRoughnessCanvas(size: number, seed: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(seed);

  // Smooth honed marble base (~0.22 roughness) with faint matte vein streaks
  ctx.fillStyle = '#383838';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    let x = rand() * size;
    let y = rand() * size;
    ctx.moveTo(x, y);
    for (let s = 0; s < 10; s++) {
      x += (rand() - 0.25) * 44;
      y += (rand() - 0.25) * 44;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = rand() > 0.4 ? '#6e6e6e' : '#242424';
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 1.5 + rand() * 4;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  return canvas;
}

function createBrushedMetalCanvas(size: number, baseHex: string, seed: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(seed);

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y++) {
    const shade = (rand() - 0.5) * 18;
    ctx.fillStyle = shade > 0 ? `rgba(255,245,220,${(shade / 255).toFixed(3)})` : `rgba(0,0,0,${(-shade / 255).toFixed(3)})`;
    ctx.fillRect(0, y, size, 1);
  }
  return canvas;
}

function createContactShadowCanvas(size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size * 0.5;
  const grad = ctx.createRadialGradient(half, half, size * 0.08, half, half, half);
  grad.addColorStop(0, 'rgba(0,0,0,0.62)');
  grad.addColorStop(0.52, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

function createGlowParticleCanvas(size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size * 0.5;
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(255,248,225,1)');
  grad.addColorStop(0.32, 'rgba(245,204,122,0.55)');
  grad.addColorStop(0.7, 'rgba(180,140,80,0.12)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

function createImpactCrackCanvas(size: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRand(907);
  const cx = size * 0.5;
  const cy = size * 0.5;

  // Soft molten crater glow center
  const core = ctx.createRadialGradient(cx, cy, 0, cx, cy, size * 0.42);
  core.addColorStop(0, 'rgba(255,244,210,0.95)');
  core.addColorStop(0.22, 'rgba(255,180,75,0.45)');
  core.addColorStop(0.55, 'rgba(80,155,255,0.14)');
  core.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = core;
  ctx.fillRect(0, 0, size, size);

  ctx.lineCap = 'round';
  const rays = 11;
  for (let r = 0; r < rays; r++) {
    let ang = (r / rays) * Math.PI * 2 + (rand() - 0.5) * 0.35;
    let x = cx;
    let y = cy;
    ctx.beginPath();
    ctx.moveTo(x, y);
    const steps = 6 + Math.floor(rand() * 4);
    for (let s = 0; s < steps; s++) {
      ang += (rand() - 0.5) * 0.55;
      const dist = (size * 0.045) + rand() * (size * 0.055);
      x += Math.cos(ang) * dist;
      y += Math.sin(ang) * dist;
      ctx.lineTo(x, y);
    }
    ctx.strokeStyle = 'rgba(255,220,145,0.92)';
    ctx.lineWidth = 2.6 + rand() * 2.2;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255,255,240,0.95)';
    ctx.lineWidth = 1.0;
    ctx.stroke();
  }
  return canvas;
}

export function createChessTextures(maxAnisotropy: number): ChessTextureSet {
  const aniso = Math.max(1, maxAnisotropy);

  const setup = (canvas: HTMLCanvasElement, isColor: boolean, repeat = 1) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat, repeat);
    tex.anisotropy = aniso;
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.needsUpdate = true;
    return tex;
  };

  // Cool honed Carrara alabaster marble for crisp cinema contrast
  const lightSquareMap = setup(
    createMarbleCanvas(512, '#e4e7ec', '#8f98a6', 'rgba(255,255,255,0.22)', 41),
    true
  );

  // Deep slate-obsidian Nero Marquina marble with faint gold veins
  const darkSquareMap = setup(
    createMarbleCanvas(512, '#141923', '#8c7650', 'rgba(65,92,135,0.18)', 89),
    true
  );

  const squareRoughnessMap = setup(createRoughnessCanvas(512, 137), false);
  const squareBumpMap = setup(createRoughnessCanvas(256, 211), false);

  const brassFrameMap = setup(createBrushedMetalCanvas(256, '#c7a25c', 301), true, 2);
  const brassRoughnessMap = setup(createBrushedMetalCanvas(256, '#484848', 313), false, 2);

  const contactShadowMap = new THREE.CanvasTexture(createContactShadowCanvas(128));
  contactShadowMap.colorSpace = THREE.NoColorSpace;

  const particleGlowMap = new THREE.CanvasTexture(createGlowParticleCanvas(64));
  particleGlowMap.colorSpace = THREE.SRGBColorSpace;

  const impactCrackMap = new THREE.CanvasTexture(createImpactCrackCanvas(512));
  impactCrackMap.colorSpace = THREE.SRGBColorSpace;

  return {
    lightSquareMap,
    darkSquareMap,
    squareRoughnessMap,
    squareBumpMap,
    brassFrameMap,
    brassRoughnessMap,
    contactShadowMap,
    particleGlowMap,
    impactCrackMap,
    dispose: () => {
      lightSquareMap.dispose();
      darkSquareMap.dispose();
      squareRoughnessMap.dispose();
      squareBumpMap.dispose();
      brassFrameMap.dispose();
      brassRoughnessMap.dispose();
      contactShadowMap.dispose();
      particleGlowMap.dispose();
      impactCrackMap.dispose();
    },
  };
}
