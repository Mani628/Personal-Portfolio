import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  playCubeBurstSound,
  playCubeSolvedSound,
  playCubeTwistSound,
} from '../utils/soundEffects';

interface RubiksCube3DProps {
  theme: 'light' | 'dark';
  className?: string;
}

type Axis = 'x' | 'y' | 'z';
type CubePhase = 'scrambling' | 'solving' | 'celebrate' | 'exploding' | 'reassembling' | 'rest';

interface CubeMove {
  axis: Axis;
  layer: -1 | 0 | 1;
  dir: 1 | -1;
  duration: number;
  userTriggered: boolean;
}

interface CubieEntry {
  mesh: THREE.Group;
  gx: number;
  gy: number;
  gz: number;
  burstDir: THREE.Vector3;
  burstSpin: THREE.Vector3;
  burstOriginPos: THREE.Vector3;
  burstOriginQuat: THREE.Quaternion;
  homeQuat: THREE.Quaternion;
}

// 2D-projected tumbling 3D-shaded piece flying across the whole viewport
interface ScreenPiece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  vRotX: number;
  vRotY: number;
  vRotZ: number;
  color: string;
  shadeColor: string;
  rimColor: string;
  age: number;
  life: number;
  isShard: boolean;
}

// Pre-allocated math helpers outside render loop (zero GC per frame)
const _posVec = new THREE.Vector3();
const _rotMat = new THREE.Matrix4();
const _bx = new THREE.Vector3();
const _by = new THREE.Vector3();
const _bz = new THREE.Vector3();
const _spinDelta = new THREE.Quaternion();
const _spinEuler = new THREE.Euler();
const _targetPos = new THREE.Vector3();

function snapUnitAxis(v: THREE.Vector3): void {
  const ax = Math.abs(v.x);
  const ay = Math.abs(v.y);
  const az = Math.abs(v.z);
  if (ax >= ay && ax >= az) {
    v.set(v.x >= 0 ? 1 : -1, 0, 0);
  } else if (ay >= ax && ay >= az) {
    v.set(0, v.y >= 0 ? 1 : -1, 0);
  } else {
    v.set(0, 0, v.z >= 0 ? 1 : -1);
  }
}

// Authentic crisp speedcube palette
const FACE_COLORS = {
  px: 0xef4444, // Right: Crimson Red
  nx: 0xf97316, // Left: Vivid Orange
  py: 0xf8fafc, // Top: Pure White
  ny: 0xfacc15, // Bottom: Bright Yellow
  pz: 0x2563eb, // Front: Cobalt Blue
  nz: 0x10b981, // Back: Emerald Green
} as const;

const SCREEN_PIECE_PALETTE = [
  { color: '#EF4444', shadeColor: '#991B1B', rimColor: '#FCA5A5' },
  { color: '#F97316', shadeColor: '#9A3412', rimColor: '#FDBA74' },
  { color: '#2563EB', shadeColor: '#1E3A8A', rimColor: '#93C5FD' },
  { color: '#10B981', shadeColor: '#065F46', rimColor: '#6EE7B7' },
  { color: '#FACC15', shadeColor: '#A16207', rimColor: '#FEF08A' },
  { color: '#F8FAFC', shadeColor: '#94A3B8', rimColor: '#FFFFFF' },
] as const;

const MOVE_POOL: ReadonlyArray<{ axis: Axis; layer: -1 | 0 | 1; dir: 1 | -1 }> = [
  { axis: 'y', layer: 1, dir: 1 },
  { axis: 'x', layer: 1, dir: 1 },
  { axis: 'z', layer: 1, dir: -1 },
  { axis: 'y', layer: -1, dir: -1 },
  { axis: 'x', layer: -1, dir: 1 },
  { axis: 'z', layer: -1, dir: 1 },
  { axis: 'y', layer: 0, dir: 1 },
  { axis: 'x', layer: 0, dir: -1 },
];

function easeOutBackGentle(t: number): number {
  const c1 = 1.15;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function createRoundedStickerShape(size: number, radius: number): THREE.Shape {
  const s = new THREE.Shape();
  const h = size * 0.5;
  const r = Math.min(radius, h * 0.45);
  s.moveTo(-h + r, -h);
  s.lineTo(h - r, -h);
  s.quadraticCurveTo(h, -h, h, -h + r);
  s.lineTo(h, h - r);
  s.quadraticCurveTo(h, h, h - r, h);
  s.lineTo(-h + r, h);
  s.quadraticCurveTo(-h, h, -h, h - r);
  s.lineTo(-h, -h + r);
  s.quadraticCurveTo(-h, -h, -h + r, -h);
  return s;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const RubiksCube3D: React.FC<RubiksCube3DProps> = ({
  theme,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const burstCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const themeRef = useRef<'light' | 'dark'>(theme);
  const applyThemeRef = useRef<((next: 'light' | 'dark') => void) | null>(null);
  const spawnBurstRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    themeRef.current = theme;
    applyThemeRef.current?.(theme);
  }, [theme]);

  // Lightweight full-screen 2D-projected 3D tumbling piece burst overlay
  useEffect(() => {
    const canvas = burstCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;
    let running = false;
    let lastTime = performance.now();
    const pieces: ScreenPiece[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const drawPiece = (p: ScreenPiece) => {
      const lifeT = p.age / p.life;
      const alpha = lifeT < 0.65 ? 1 : Math.max(0, 1 - (lifeT - 0.65) / 0.35);
      if (alpha <= 0.01) return;

      const scaleX = 0.35 + 0.65 * Math.abs(Math.cos(p.rotY));
      const scaleY = 0.35 + 0.65 * Math.abs(Math.cos(p.rotX));
      const s = p.size * (1 - lifeT * 0.18);

      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotZ);
      ctx.scale(scaleX, scaleY);
      ctx.globalAlpha = alpha;

      if (p.isShard) {
        // Glossy beveled sticker tile shard
        const r = s * 0.22;
        const h = s * 0.5;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.roundRect(-h, -h, s, s, r);
        ctx.fill();
        ctx.strokeStyle = p.rimColor;
        ctx.lineWidth = 1;
        ctx.stroke();

        // Tiny glossy corner highlight
        ctx.fillStyle = 'rgba(255,255,255,0.45)';
        ctx.beginPath();
        ctx.roundRect(-h + 1.5, -h + 1.5, s * 0.42, s * 0.28, r * 0.6);
        ctx.fill();
      } else {
        // Mini 3D cubie block with dark chassis border + extruded face
        const h = s * 0.5;
        const depth = Math.max(2, s * 0.26);
        const r = s * 0.2;

        // Back extrusion face (3D thickness illusion)
        ctx.fillStyle = themeRef.current === 'dark' ? '#27272A' : '#18181B';
        ctx.beginPath();
        ctx.roundRect(-h + depth * 0.6, -h + depth * 0.6, s, s, r);
        ctx.fill();

        // Shaded side bezel
        ctx.fillStyle = p.shadeColor;
        ctx.beginPath();
        ctx.roundRect(-h + depth * 0.25, -h + depth * 0.25, s, s, r);
        ctx.fill();

        // Front dark cubie shell
        ctx.fillStyle = '#141418';
        ctx.beginPath();
        ctx.roundRect(-h, -h, s, s, r);
        ctx.fill();

        // Inset glossy sticker color tile
        const inset = s * 0.14;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.roundRect(-h + inset, -h + inset, s - inset * 2, s - inset * 2, r * 0.7);
        ctx.fill();

        // Crisp specular glint
        ctx.fillStyle = 'rgba(255,255,255,0.38)';
        ctx.beginPath();
        ctx.roundRect(
          -h + inset + 1,
          -h + inset + 1,
          (s - inset * 2) * 0.55,
          (s - inset * 2) * 0.28,
          r * 0.35
        );
        ctx.fill();
      }

      ctx.restore();
    };

    const tickOverlay = (now: number) => {
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.045);
      lastTime = now;
      ctx.clearRect(0, 0, width, height);

      for (let i = pieces.length - 1; i >= 0; i--) {
        const p = pieces[i];
        p.age += dt;
        if (p.age >= p.life) {
          pieces.splice(i, 1);
          continue;
        }
        // Air drag + playful gravity arc across viewport
        p.vx *= Math.exp(-1.15 * dt);
        p.vy = p.vy * Math.exp(-0.55 * dt) + 640 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rotX += p.vRotX * dt;
        p.rotY += p.vRotY * dt;
        p.rotZ += p.vRotZ * dt;

        drawPiece(p);
      }

      if (pieces.length > 0) {
        rafId = window.requestAnimationFrame(tickOverlay);
      } else {
        running = false;
        ctx.clearRect(0, 0, width, height);
      }
    };

    spawnBurstRef.current = () => {
      if (prefersReduced) return;
      const anchor = mountRef.current;
      if (!anchor) return;
      const rect = anchor.getBoundingClientRect();
      // Skip bursting if cube is scrolled completely offscreen
      if (rect.bottom < -40 || rect.top > window.innerHeight + 40) return;

      const ox = rect.left + rect.width * 0.5;
      const oy = rect.top + rect.height * 0.5;
      const count = 28;
      // Keep active count bounded if user clicks rapidly
      if (pieces.length > 90) pieces.splice(0, pieces.length - 60);

      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.36;
        const speed = 220 + Math.random() * 440;
        const palette = SCREEN_PIECE_PALETTE[i % SCREEN_PIECE_PALETTE.length];
        const isShard = i % 3 === 0;
        pieces.push({
          x: ox + Math.cos(angle) * (6 + Math.random() * 14),
          y: oy + Math.sin(angle) * (6 + Math.random() * 14),
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (110 + Math.random() * 170),
          size: isShard ? 9 + Math.random() * 7 : 12 + Math.random() * 10,
          rotX: Math.random() * Math.PI * 2,
          rotY: Math.random() * Math.PI * 2,
          rotZ: Math.random() * Math.PI * 2,
          vRotX: (Math.random() - 0.5) * 11,
          vRotY: (Math.random() - 0.5) * 11,
          vRotZ: (Math.random() - 0.5) * 9,
          color: palette.color,
          shadeColor: palette.shadeColor,
          rimColor: palette.rimColor,
          age: 0,
          life: 1.1 + Math.random() * 0.75,
          isShard,
        });
      }

      if (!running) {
        running = true;
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tickOverlay);
      }
    };

    return () => {
      spawnBurstRef.current = null;
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(container.clientWidth, 64);
    const height = Math.max(container.clientHeight, 64);

    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 40);
    camera.position.set(0, 0, 9.4);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    // Mandatory studio reflection environment map (RoomEnvironment + PMREM)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    // Balanced warm/cool studio 3-point lighting rig
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfffbeb, 2.2);
    keyLight.position.set(5, 6.5, 6.5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0x93c5fd, 0.9);
    fillLight.position.set(-5.5, -2.5, 4);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xe2e8f0, 1.35);
    rimLight.position.set(-2, 4.5, -6);
    scene.add(rimLight);

    // Root transforms: outer tilt/float group -> inner rotating cube group -> active slice pivot
    const floatGroup = new THREE.Group();
    scene.add(floatGroup);

    const cubeRoot = new THREE.Group();
    cubeRoot.rotation.set(0.46, -0.68, 0.08);
    floatGroup.add(cubeRoot);

    const slicePivot = new THREE.Group();
    cubeRoot.add(slicePivot);

    // Shared geometries (disposed cleanly on unmount)
    const cubieSize = 0.88;
    const spacing = 0.94;
    const bodyGeo = new RoundedBoxGeometry(cubieSize, cubieSize, cubieSize, 3, 0.11);

    const stickerShape = createRoundedStickerShape(0.69, 0.12);
    const stickerGeo = new THREE.ExtrudeGeometry(stickerShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.022,
      bevelThickness: 0.018,
    });
    stickerGeo.center();

    // Internal machined metallic core sphere seen inside micro-gaps & during explosion
    const coreGeo = new THREE.SphereGeometry(0.9, 20, 16);
    const coreMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x1d4ed8,
      emissiveIntensity: 0.28,
      metalness: 0.86,
      roughness: 0.22,
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    cubeRoot.add(coreMesh);

    // Matte ABS chassis material (contrasts >= 0.45 roughness against glossy clearcoated tiles)
    const bodyMat = new THREE.MeshStandardMaterial({
      color: themeRef.current === 'dark' ? 0x1f2026 : 0x141418,
      roughness: 0.62,
      metalness: 0.12,
    });

    const stickerMats: Record<keyof typeof FACE_COLORS, THREE.MeshPhysicalMaterial> = {
      px: new THREE.MeshPhysicalMaterial({
        color: FACE_COLORS.px,
        roughness: 0.16,
        metalness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      }),
      nx: new THREE.MeshPhysicalMaterial({
        color: FACE_COLORS.nx,
        roughness: 0.16,
        metalness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      }),
      py: new THREE.MeshPhysicalMaterial({
        color: FACE_COLORS.py,
        roughness: 0.16,
        metalness: 0.02,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      }),
      ny: new THREE.MeshPhysicalMaterial({
        color: FACE_COLORS.ny,
        roughness: 0.16,
        metalness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      }),
      pz: new THREE.MeshPhysicalMaterial({
        color: FACE_COLORS.pz,
        roughness: 0.15,
        metalness: 0.06,
        clearcoat: 1.0,
        clearcoatRoughness: 0.07,
      }),
      nz: new THREE.MeshPhysicalMaterial({
        color: FACE_COLORS.nz,
        roughness: 0.16,
        metalness: 0.05,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      }),
    };

    const cubies: CubieEntry[] = [];
    const tileOffset = cubieSize * 0.5 + 0.012;

    for (let x = -1; x <= 1; x++) {
      for (let y = -1; y <= 1; y++) {
        for (let z = -1; z <= 1; z++) {
          const group = new THREE.Group();
          group.position.set(x * spacing, y * spacing, z * spacing);

          const body = new THREE.Mesh(bodyGeo, bodyMat);
          group.add(body);

          if (x === 1) {
            const tile = new THREE.Mesh(stickerGeo, stickerMats.px);
            tile.position.x = tileOffset;
            tile.rotation.y = Math.PI * 0.5;
            group.add(tile);
          }
          if (x === -1) {
            const tile = new THREE.Mesh(stickerGeo, stickerMats.nx);
            tile.position.x = -tileOffset;
            tile.rotation.y = -Math.PI * 0.5;
            group.add(tile);
          }
          if (y === 1) {
            const tile = new THREE.Mesh(stickerGeo, stickerMats.py);
            tile.position.y = tileOffset;
            tile.rotation.x = -Math.PI * 0.5;
            group.add(tile);
          }
          if (y === -1) {
            const tile = new THREE.Mesh(stickerGeo, stickerMats.ny);
            tile.position.y = -tileOffset;
            tile.rotation.x = Math.PI * 0.5;
            group.add(tile);
          }
          if (z === 1) {
            const tile = new THREE.Mesh(stickerGeo, stickerMats.pz);
            tile.position.z = tileOffset;
            group.add(tile);
          }
          if (z === -1) {
            const tile = new THREE.Mesh(stickerGeo, stickerMats.nz);
            tile.position.z = -tileOffset;
            tile.rotation.y = Math.PI;
            group.add(tile);
          }

          const dir = new THREE.Vector3(x, y, z);
          if (dir.lengthSq() === 0) dir.set(0, 1, 0);
          else dir.normalize();

          cubeRoot.add(group);
          cubies.push({
            mesh: group,
            gx: x,
            gy: y,
            gz: z,
            burstDir: dir,
            burstSpin: new THREE.Vector3(
              (Math.random() - 0.5) * 9,
              (Math.random() - 0.5) * 9,
              (Math.random() - 0.5) * 9
            ),
            burstOriginPos: group.position.clone(),
            burstOriginQuat: group.quaternion.clone(),
            homeQuat: group.quaternion.clone(),
          });
        }
      }
    }

    const applyThemeLighting = (mode: 'light' | 'dark') => {
      if (mode === 'dark') {
        bodyMat.color.setHex(0x1f2026);
        hemiLight.intensity = 1.15;
        keyLight.intensity = 2.35;
        fillLight.color.setHex(0x60a5fa);
        fillLight.intensity = 1.15;
        rimLight.intensity = 1.85;
        renderer.toneMappingExposure = 1.14;
      } else {
        bodyMat.color.setHex(0x141418);
        hemiLight.intensity = 0.9;
        keyLight.intensity = 2.15;
        fillLight.color.setHex(0x93c5fd);
        fillLight.intensity = 0.85;
        rimLight.intensity = 1.15;
        renderer.toneMappingExposure = 1.06;
      }
    };
    applyThemeRef.current = applyThemeLighting;
    applyThemeLighting(themeRef.current);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Continuous autonomous state machine:
    // scrambling -> solving -> celebrate -> exploding (screen burst!) -> reassembling -> rest -> loop
    const moveQueue: CubeMove[] = [];
    const appliedHistory: Array<{ axis: Axis; layer: -1 | 0 | 1; dir: 1 | -1 }> = [];
    let activeMove: CubeMove | null = null;
    let activeSlice: CubieEntry[] = [];
    let moveElapsed = 0;
    let moveSoundCounter = 0;
    let seqCursor = 0;

    let phase: CubePhase = 'rest';
    let phaseTimer = 0.25;
    let burstPulse = 0;

    // Interactive pointer drag & hover state
    let isHovered = false;
    let isDragging = false;
    let dragMoved = false;
    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let dragRotX = 0;
    let dragRotY = 0;
    let velRotX = 0;
    let velRotY = 0;
    let hoverLeanX = 0;
    let hoverLeanY = 0;

    const getCoord = (c: CubieEntry, axis: Axis): number =>
      axis === 'x' ? c.gx : axis === 'y' ? c.gy : c.gz;

    const startNextMove = () => {
      if (activeMove || moveQueue.length === 0) return;
      const next = moveQueue.shift()!;
      activeMove = next;
      moveElapsed = 0;
      activeSlice = cubies.filter((c) => getCoord(c, next.axis) === next.layer);

      slicePivot.rotation.set(0, 0, 0);
      cubeRoot.updateMatrixWorld(true);
      for (let i = 0; i < activeSlice.length; i++) {
        slicePivot.attach(activeSlice[i].mesh);
      }

      if (next.userTriggered) {
        playCubeTwistSound(moveSoundCounter++);
      }
    };

    const finishActiveMove = () => {
      if (!activeMove) return;
      const { axis, dir } = activeMove;
      const targetAngle = dir * (Math.PI * 0.5);

      slicePivot.rotation.set(
        axis === 'x' ? targetAngle : 0,
        axis === 'y' ? targetAngle : 0,
        axis === 'z' ? targetAngle : 0
      );
      cubeRoot.updateMatrixWorld(true);

      for (let i = 0; i < activeSlice.length; i++) {
        const c = activeSlice[i];
        cubeRoot.attach(c.mesh);

        c.gx = Math.max(-1, Math.min(1, Math.round(c.mesh.position.x / spacing)));
        c.gy = Math.max(-1, Math.min(1, Math.round(c.mesh.position.y / spacing)));
        c.gz = Math.max(-1, Math.min(1, Math.round(c.mesh.position.z / spacing)));
        _posVec.set(c.gx * spacing, c.gy * spacing, c.gz * spacing);
        c.mesh.position.copy(_posVec);

        _rotMat.makeRotationFromQuaternion(c.mesh.quaternion);
        _rotMat.extractBasis(_bx, _by, _bz);
        snapUnitAxis(_bx);
        snapUnitAxis(_by);
        snapUnitAxis(_bz);
        _rotMat.makeBasis(_bx, _by, _bz);
        c.mesh.quaternion.setFromRotationMatrix(_rotMat);
        c.homeQuat.copy(c.mesh.quaternion);
      }

      slicePivot.rotation.set(0, 0, 0);
      activeSlice = [];
      activeMove = null;
    };

    const beginExplosion = (withSound: boolean) => {
      // Safety: make sure all cubies are cleanly parented back to cubeRoot before exploding
      if (activeMove) {
        finishActiveMove();
      }
      moveQueue.length = 0;

      for (let i = 0; i < cubies.length; i++) {
        const c = cubies[i];
        c.burstOriginPos.set(c.gx * spacing, c.gy * spacing, c.gz * spacing);
        c.burstOriginQuat.copy(c.homeQuat);
        c.burstDir.set(
          c.gx + (Math.random() - 0.5) * 0.45,
          c.gy + (Math.random() - 0.5) * 0.45,
          c.gz + (Math.random() - 0.5) * 0.45
        );
        if (c.burstDir.lengthSq() < 0.01) c.burstDir.set(0, 1, 0);
        c.burstDir.normalize();
        c.burstSpin.set(
          (Math.random() - 0.5) * 10,
          (Math.random() - 0.5) * 10,
          (Math.random() - 0.5) * 10
        );
      }

      burstPulse = 1.0;
      phase = 'exploding';
      phaseTimer = 0;

      // Launch full-screen tumbling 3D Rubik's pieces outward across viewport!
      spawnBurstRef.current?.();
      if (withSound) {
        playCubeBurstSound();
      }
    };

    const startNextScramble = (count: number, duration: number, userTriggered: boolean) => {
      moveQueue.length = 0;
      for (let i = 0; i < count; i++) {
        const m = MOVE_POOL[(seqCursor + i) % MOVE_POOL.length];
        appliedHistory.push(m);
        moveQueue.push({
          axis: m.axis,
          layer: m.layer,
          dir: m.dir,
          duration,
          userTriggered,
        });
      }
      seqCursor = (seqCursor + count + 1) % MOVE_POOL.length;
      phase = 'scrambling';
      startNextMove();
    };

    const startSolvingHistory = (duration: number, userTriggered: boolean) => {
      moveQueue.length = 0;
      while (appliedHistory.length > 0) {
        const prev = appliedHistory.pop()!;
        moveQueue.push({
          axis: prev.axis,
          layer: prev.layer,
          dir: (prev.dir * -1) as 1 | -1,
          duration,
          userTriggered,
        });
      }
      if (moveQueue.length === 0) {
        beginExplosion(userTriggered);
        return;
      }
      phase = 'solving';
      startNextMove();
    };

    const handleUserClick = () => {
      if (prefersReduced) {
        spawnBurstRef.current?.();
        return;
      }
      if (phase === 'scrambling' || phase === 'solving') {
        // Hurry right into solving & bursting!
        moveQueue.length = 0;
        if (activeMove) {
          activeMove.duration = Math.min(activeMove.duration, 0.12);
          activeMove.userTriggered = true;
        }
        while (appliedHistory.length > 0) {
          const prev = appliedHistory.pop()!;
          moveQueue.push({
            axis: prev.axis,
            layer: prev.layer,
            dir: (prev.dir * -1) as 1 | -1,
            duration: 0.14,
            userTriggered: true,
          });
        }
        phase = 'solving';
        if (!activeMove) startNextMove();
      } else if (phase === 'rest' || phase === 'celebrate' || phase === 'reassembling') {
        beginExplosion(true);
      } else if (phase === 'exploding') {
        // Fire another joyful screen burst on rapid tap!
        spawnBurstRef.current?.();
        playCubeBurstSound();
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      isDragging = true;
      dragMoved = false;
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      renderer.domElement.setPointerCapture?.(e.pointerId);
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 2 - 1;
      const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 2 - 1;
      hoverLeanY = nx * 0.24;
      hoverLeanX = ny * 0.18;

      if (!isDragging) return;
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;

      if (Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY) > 5) {
        dragMoved = true;
      }
      dragRotY += dx * 0.015;
      dragRotX += dy * 0.015;
      velRotY = dx * 0.008;
      velRotX = dy * 0.008;
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      renderer.domElement.releasePointerCapture?.(e.pointerId);
      if (!dragMoved) {
        handleUserClick();
      }
    };

    const handlePointerEnter = () => {
      isHovered = true;
    };

    const handlePointerLeave = () => {
      isHovered = false;
      hoverLeanX = 0;
      hoverLeanY = 0;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        handleUserClick();
      }
    };

    const el = renderer.domElement;
    el.addEventListener('pointerdown', handlePointerDown);
    el.addEventListener('pointermove', handlePointerMove);
    el.addEventListener('pointerup', handlePointerUp);
    el.addEventListener('pointercancel', handlePointerUp);
    el.addEventListener('pointerenter', handlePointerEnter);
    el.addEventListener('pointerleave', handlePointerLeave);
    container.addEventListener('keydown', handleKeyDown);

    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(container.clientWidth, 48);
      const h = Math.max(container.clientHeight, 48);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    let disposed = false;
    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 6);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 6);
    }

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min(Math.max((now - lastTime) / 1000, 0.001), 0.05);
      lastTime = now;
      elapsed += dt;

      if (!prefersReduced) {
        if (phase === 'rest') {
          phaseTimer -= dt;
          if (phaseTimer <= 0) {
            startNextScramble(4, 0.24, false);
          }
        } else if (phase === 'scrambling' || phase === 'solving') {
          if (activeMove) {
            moveElapsed += dt;
            const t = Math.min(1, moveElapsed / activeMove.duration);
            const eased = easeOutBackGentle(t);
            const angle = activeMove.dir * (Math.PI * 0.5) * eased;

            slicePivot.rotation.set(
              activeMove.axis === 'x' ? angle : 0,
              activeMove.axis === 'y' ? angle : 0,
              activeMove.axis === 'z' ? angle : 0
            );

            if (t >= 1) {
              const wasUser = activeMove.userTriggered;
              finishActiveMove();
              if (moveQueue.length > 0) {
                startNextMove();
              } else if (phase === 'scrambling') {
                startSolvingHistory(0.21, wasUser);
              } else {
                // Fully solved! Trigger celebratory micro-beat then burst across the screen!
                if (wasUser) playCubeSolvedSound();
                phase = 'celebrate';
                phaseTimer = 0.16;
                burstPulse = 0.65;
              }
            }
          } else if (moveQueue.length > 0) {
            startNextMove();
          }
        } else if (phase === 'celebrate') {
          phaseTimer -= dt;
          if (phaseTimer <= 0) {
            beginExplosion(false);
          }
        } else if (phase === 'exploding') {
          phaseTimer += dt;
          const dur = 0.78;
          const t = Math.min(1, phaseTimer / dur);
          const dist = easeOutCubic(t) * 2.55;
          const shrink = Math.max(0.001, 1 - Math.max(0, (t - 0.35) / 0.65) * 0.96);

          coreMesh.scale.setScalar(Math.max(0.001, 1 - easeOutCubic(t) * 0.85));
          coreMat.emissiveIntensity = 0.3 + Math.sin(t * Math.PI) * 1.6;

          for (let i = 0; i < cubies.length; i++) {
            const c = cubies[i];
            _targetPos.copy(c.burstOriginPos).addScaledVector(c.burstDir, dist);
            c.mesh.position.copy(_targetPos);
            c.mesh.scale.setScalar(shrink);

            _spinEuler.set(
              c.burstSpin.x * t,
              c.burstSpin.y * t,
              c.burstSpin.z * t
            );
            _spinDelta.setFromEuler(_spinEuler);
            c.mesh.quaternion.copy(c.burstOriginQuat).multiply(_spinDelta);
          }

          if (t >= 1) {
            phase = 'reassembling';
            phaseTimer = 0;
          }
        } else if (phase === 'reassembling') {
          phaseTimer += dt;
          const dur = 0.56;
          const t = Math.min(1, phaseTimer / dur);
          const inv = 1 - easeInOutCubic(t);
          const dist = inv * 1.95;
          const scaleVal = 0.1 + easeOutBackGentle(t) * 0.9;

          coreMesh.scale.setScalar(0.15 + easeOutCubic(t) * 0.85);
          coreMat.emissiveIntensity = 0.28 + inv * 0.55;

          for (let i = 0; i < cubies.length; i++) {
            const c = cubies[i];
            _targetPos.copy(c.burstOriginPos).addScaledVector(c.burstDir, dist);
            c.mesh.position.copy(_targetPos);
            c.mesh.scale.setScalar(Math.max(0.01, scaleVal));

            _spinEuler.set(
              c.burstSpin.x * inv,
              c.burstSpin.y * inv,
              c.burstSpin.z * inv
            );
            _spinDelta.setFromEuler(_spinEuler);
            c.mesh.quaternion.copy(c.burstOriginQuat).multiply(_spinDelta);
          }

          if (t >= 1) {
            // Snap cleanly back into solved grid before starting next continuous cycle
            coreMesh.scale.setScalar(1);
            coreMat.emissiveIntensity = 0.28;
            for (let i = 0; i < cubies.length; i++) {
              const c = cubies[i];
              c.mesh.position.set(c.gx * spacing, c.gy * spacing, c.gz * spacing);
              c.mesh.scale.setScalar(1);
              c.mesh.quaternion.copy(c.homeQuat);
            }
            phase = 'rest';
            phaseTimer = 0.42;
          }
        }
      }

      // Smooth spring damping on drag momentum + hover lean + calm floating bob
      if (!isDragging) {
        dragRotY += velRotY;
        dragRotX += velRotX;
        velRotY *= Math.exp(-8 * dt);
        velRotX *= Math.exp(-8 * dt);
        dragRotY = THREE.MathUtils.damp(dragRotY, 0, 1.4, dt);
        dragRotX = THREE.MathUtils.damp(dragRotX, 0, 1.4, dt);
      }

      burstPulse = THREE.MathUtils.damp(burstPulse, 0, 5.5, dt);

      const spinSpeed = isHovered ? 0.58 : 0.34;
      const baseTiltX = prefersReduced ? 0.46 : 0.46 + Math.sin(elapsed * 0.9) * 0.14;
      const baseYawY = prefersReduced ? -0.68 : -0.68 + elapsed * spinSpeed;

      cubeRoot.rotation.x = THREE.MathUtils.damp(
        cubeRoot.rotation.x,
        baseTiltX + dragRotX + hoverLeanX,
        8,
        dt
      );
      cubeRoot.rotation.y = baseYawY + dragRotY + hoverLeanY;
      cubeRoot.rotation.z = prefersReduced ? 0.08 : 0.08 + Math.sin(elapsed * 0.65) * 0.05;

      const targetScale = 1 + (isHovered ? 0.08 : 0) + burstPulse * 0.14;
      const s = THREE.MathUtils.damp(floatGroup.scale.x, targetScale, 10, dt);
      floatGroup.scale.setScalar(s);
      floatGroup.position.y = prefersReduced ? 0 : Math.sin(elapsed * 1.9) * 0.09;

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    renderer.render(scene, camera);
    if (!prefersReduced) {
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    }

    return () => {
      disposed = true;
      applyThemeRef.current = null;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      el.removeEventListener('pointerdown', handlePointerDown);
      el.removeEventListener('pointermove', handlePointerMove);
      el.removeEventListener('pointerup', handlePointerUp);
      el.removeEventListener('pointercancel', handlePointerUp);
      el.removeEventListener('pointerenter', handlePointerEnter);
      el.removeEventListener('pointerleave', handlePointerLeave);
      container.removeEventListener('keydown', handleKeyDown);

      bodyGeo.dispose();
      stickerGeo.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      bodyMat.dispose();
      Object.values(stickerMats).forEach((m) => m.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <>
      <div
        ref={mountRef}
        role="button"
        tabIndex={0}
        data-sound-custom="true"
        aria-label="Interactive 3D Rubik's cube — continuously solves and bursts pieces across the screen; click to burst now or drag to rotate"
        title="Click to burst · Drag to rotate"
        className={`relative shrink-0 cursor-grab select-none active:cursor-grabbing focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 rounded-xl ${className}`}
      />
      {typeof document !== 'undefined' &&
        createPortal(
          <canvas
            ref={burstCanvasRef}
            aria-hidden="true"
            className="pointer-events-none fixed inset-0 z-50 h-screen w-screen"
          />,
          document.body
        )}
    </>
  );
};
