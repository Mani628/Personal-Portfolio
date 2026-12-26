import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  buildChessPieceGroup,
  createPieceMaterials,
  createSharedPieceGeometries,
  PieceKind,
  PieceSide,
} from './chessPieces';
import { createQueenSwordRig } from './buildQueenSword';
import { createChessTextures } from './chessTextures';

// Two quick continuous midgame moves -> immediate sword cleave checkmate -> quick title lock!
export const CHESS_MOVE1_START = 0.34; // 28. Bc4! (White Bishop d3 -> c4)
export const CHESS_MOVE1_END = 0.78;
export const CHESS_MOVE2_START = 0.78; // 28... Rf7 (Black Rook g7 -> f7)
export const CHESS_MOVE2_END = 1.22;
export const CHESS_DRAW_SOUND_TIME = 1.02;
export const CHESS_LUNGE_START = 1.22; // 29. Qxf7# (White Queen h5 -> f7)
export const CHESS_IMPACT_TIME = 1.72;
export const CHESS_TOPPLE_START = 1.94;
export const CHESS_TOPPLE_END = 2.86;
export const CHESS_TITLE_START = 2.08;
export const CHESS_TIMELINE_END = 4.4;

export interface ChessMoveSpec {
  id: string;
  notation: string;
  label: string;
  time: number;
}

export const MIDGAME_CAPTIONS: ReadonlyArray<ChessMoveSpec> = [
  { id: 'c1', notation: '28. Bc4!', label: 'Attack lane locked', time: 0.34 },
  { id: 'c2', notation: '28... Rf7', label: 'Last defender steps in', time: 0.8 },
  { id: 'c3', notation: '29. Qxf7#', label: 'Checkmate', time: 1.66 },
];

// Reusable module-scope math helpers (zero GC per frame)
const _camPos = new THREE.Vector3();
const _camLook = new THREE.Vector3();
const _sparkMat = new THREE.Matrix4();
const _sparkPos = new THREE.Vector3();
const _sparkDir = new THREE.Vector3();
const _sparkQuat = new THREE.Quaternion();
const _sparkScale = new THREE.Vector3();
const _upAxis = new THREE.Vector3(0, 1, 0);
const _bgDark = new THREE.Color('#050912');
const _bgLight = new THREE.Color('#dfe4ea');
const _tableDark = new THREE.Color('#070b14');
const _tableLight = new THREE.Color('#c8cfd8');
const _whitePieceDark = new THREE.Color('#eef1f6');
const _whitePieceLight = new THREE.Color('#f7f8fb');
const _blackPieceDark = new THREE.Color('#141925');
const _blackPieceLight = new THREE.Color('#1f232c');
const _dummy = new THREE.Object3D();

export function squareToWorld(file: number, rank: number): [number, number] {
  return [file - 3.5, 3.5 - rank];
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function easeOutExpo(t: number): number {
  return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
}

function easeKingFall(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  if (c < 0.76) {
    const u = c / 0.76;
    return u * u * u;
  }
  const u = (c - 0.76) / 0.24;
  return 1.0 - Math.sin(u * Math.PI) * 0.08 * (1 - u);
}

// Hollywood color-grading & VFX shader pass:
// - Split-tone cool midnight-teal shadows + burnished gold/champagne highlights
// - Filmic S-curve contrast & saturation balance
// - Built-in horizontal anamorphic lens flare streak sampling bright HDR highlights
// - Impact chromatic aberration punch + cinema vignette + fine 35mm film grain
const CinemaGradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uAberration: { value: 0 },
    uFlareStrength: { value: 0.26 },
    uDark: { value: 1.0 },
  },
  vertexShader: `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uAberration;
    uniform float uFlareStrength;
    uniform float uDark;
    varying vec2 vUv;

    float hash(vec2 p) {
      p = fract(p * vec2(234.34, 435.345));
      p += dot(p, p + 34.23);
      return fract(p.x * p.y);
    }

    void main() {
      vec2 dir = vUv - 0.5;
      float dist = length(dir);
      vec2 caOff = dir * uAberration * dist;

      vec3 col;
      col.r = texture2D(tDiffuse, vUv + caOff).r;
      col.g = texture2D(tDiffuse, vUv).g;
      col.b = texture2D(tDiffuse, vUv - caOff).b;

      // Subtle Panavision horizontal anamorphic streak from bright sword/spark highlights
      vec3 streak = vec3(0.0);
      for (int i = -4; i <= 4; i++) {
        if (i == 0) continue;
        float fi = float(i);
        vec2 su = vUv + vec2(fi * 0.0115, 0.0);
        vec3 s = texture2D(tDiffuse, clamp(su, 0.0, 1.0)).rgb;
        float lum = dot(s, vec3(0.2126, 0.7152, 0.0722));
        float w = exp(-abs(fi) * 0.42);
        streak += s * smoothstep(0.68, 1.4, lum) * w;
      }
      col += streak * vec3(0.45, 0.78, 1.15) * uFlareStrength * 0.14;

      // Cinema color timing: deep cool steel shadows + burnished warm highlights + crisp S-curve
      float luma = dot(col, vec3(0.2126, 0.7152, 0.0722));
      vec3 shadowTint = mix(vec3(0.98, 0.99, 1.01), vec3(0.86, 0.95, 1.08), uDark);
      vec3 highTint = mix(vec3(1.01, 1.0, 0.99), vec3(1.08, 1.01, 0.91), uDark);
      col *= mix(shadowTint, highTint, smoothstep(0.15, 0.85, luma));

      // Gentle contrast S-curve without crushing marble detail
      col = mix(col, col * col * (3.0 - 2.0 * col), mix(0.14, 0.28, uDark));

      // Subtle balanced saturation boost
      float g2 = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(g2), col, 1.14);

      // Soft theater vignette
      float vig = smoothstep(0.98, 0.28, dist);
      col *= mix(mix(0.84, 0.56, uDark), 1.0, vig);

      // Fine 35mm film grain
      float grain = (hash(vUv * 1024.0 + fract(uTime * 12.1) * 90.0) - 0.5) * 0.022;
      col = max(col + grain, 0.0);

      gl_FragColor = vec4(col, 1.0);
    }
  `,
};

interface ShardState {
  mesh: THREE.Mesh;
  ox: number;
  oy: number;
  oz: number;
  vx: number;
  vy: number;
  vz: number;
  rx: number;
  ry: number;
  rz: number;
  vrx: number;
  vry: number;
  vrz: number;
}

interface SparkStreak {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
}

interface AmbientMote {
  x: number;
  y: number;
  z: number;
  baseY: number;
  phase: number;
  speed: number;
}

export interface ChessSceneController {
  update: (
    timelineSec: number,
    elapsedSec: number,
    dt: number,
    isDark: boolean,
    pointerX: number,
    pointerY: number
  ) => void;
  afterDraw: (cb: () => void) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
  isSoftwareGl: boolean;
}

export function createChessSceneController(
  container: HTMLDivElement,
  initialDark: boolean
): ChessSceneController | null {
  const isSoftwareGl = (() => {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  })();

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
  } catch {
    return null;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = initialDark ? 1.16 : 1.04;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const initBg = initialDark ? _bgDark : _bgLight;
  scene.background = initBg.clone();
  const fog = new THREE.FogExp2(initBg.getHex(), initialDark ? 0.042 : 0.03);
  scene.fog = fog;

  const initW = Math.max(container.clientWidth, 1);
  const initH = Math.max(container.clientHeight, 1);
  const camera = new THREE.PerspectiveCamera(35, initW / initH, 0.1, 100);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  pmrem.dispose();

  const textures = createChessTextures(renderer.capabilities.getMaxAnisotropy());

  // --- Post-Processing Pipeline (GPU: Tight Crisp Bloom + Color Grade + Anamorphic Streaks) ---
  let composer: EffectComposer | null = null;
  let bloomPass: UnrealBloomPass | null = null;
  let gradePass: ShaderPass | null = null;
  if (!isSoftwareGl) {
    composer = new EffectComposer(renderer);
    composer.addPass(new RenderPass(scene, camera));
    // Higher threshold (0.85) keeps marble & piece bevels razor-sharp while sparks/blade glow richly!
    bloomPass = new UnrealBloomPass(new THREE.Vector2(initW, initH), 0.52, 0.44, 0.85);
    composer.addPass(bloomPass);
    gradePass = new ShaderPass(CinemaGradeShader);
    gradePass.uniforms.uDark.value = initialDark ? 1.0 : 0.0;
    composer.addPass(gradePass);
    composer.addPass(new OutputPass());
  }

  // --- Atmospheric Teal-Indigo Cathedral Backdrop Dome ---
  const skyGeo = new THREE.SphereGeometry(52, 32, 20);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: { uDark: { value: initialDark ? 1 : 0 } },
    vertexShader: `
      varying vec3 vPos;
      void main() {
        vPos = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uDark;
      varying vec3 vPos;
      void main() {
        vec3 n = normalize(vPos);
        float h = clamp((vPos.y + 8.0) / 36.0, 0.0, 1.0);
        float keyHalo = exp(-pow(max(length(n - normalize(vec3(0.45, 0.35, -0.82))), 1e-4), 1.7) * 3.0);
        float coolRim = exp(-pow(max(length(n - normalize(vec3(-0.65, 0.2, -0.7))), 1e-4), 1.6) * 2.6);
        vec3 darkBot = vec3(0.018, 0.028, 0.052);
        vec3 darkTop = vec3(0.036, 0.068, 0.13);
        vec3 darkCol = mix(darkBot, darkTop, h)
          + vec3(0.24, 0.14, 0.05) * keyHalo * 0.48
          + vec3(0.08, 0.22, 0.38) * coolRim * 0.55;
        vec3 lightBot = vec3(0.80, 0.84, 0.89);
        vec3 lightTop = vec3(0.95, 0.96, 0.98);
        vec3 lightCol = mix(lightBot, lightTop, h);
        gl_FragColor = vec4(mix(lightCol, darkCol, uDark), 1.0);
      }
    `,
    side: THREE.BackSide,
    depthWrite: false,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  // --- Volumetric God-Ray Shafts (cool steel-blue + warm amber backlight shafts!) ---
  const shaftGeo = new THREE.CylinderGeometry(0.4, 3.6, 15.5, 24, 1, true);
  const shaftWarmMat = new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: initialDark ? 0.12 : 0.035 }, uColor: { value: new THREE.Color('#ffd38a') } },
    vertexShader: `
      varying vec2 vUv; varying vec3 vNormal; varying vec3 vViewPos;
      void main() {
        vUv = uv;
        vNormal = normalize(normalMatrix * normal);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mv.xyz;
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uOpacity; uniform vec3 uColor;
      varying vec2 vUv; varying vec3 vNormal; varying vec3 vViewPos;
      void main() {
        float rim = abs(dot(normalize(vNormal), normalize(vViewPos)));
        float fadeY = smoothstep(0.0, 0.26, vUv.y) * smoothstep(1.0, 0.38, vUv.y);
        gl_FragColor = vec4(uColor, pow(max(rim, 1e-4), 1.9) * fadeY * uOpacity);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const shaftCoolMat = shaftWarmMat.clone();
  shaftCoolMat.uniforms = {
    uOpacity: { value: initialDark ? 0.14 : 0.04 },
    uColor: { value: new THREE.Color('#6fb8ff') },
  };
  const s1 = new THREE.Mesh(shaftGeo, shaftWarmMat);
  s1.position.set(1.6, 6.2, -2.5);
  s1.rotation.set(0.18, 0, -0.28);
  const s2 = new THREE.Mesh(shaftGeo, shaftCoolMat);
  s2.position.set(-2.1, 6.6, -2.0);
  s2.rotation.set(0.22, 0, 0.24);
  scene.add(s1, s2);

  // --- Balanced Studio Lighting Rig (Crisp Color-Temp Separation: Cool Cyan Rim vs. Warm Amber Key) ---
  const hemiLight = new THREE.HemisphereLight(
    initialDark ? 0x6ea6f0 : 0xf4f7fb,
    initialDark ? 0x1a1410 : 0x7a808a,
    initialDark ? 0.56 : 0.92
  );
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffdca3, initialDark ? 3.2 : 2.35);
  keyLight.position.set(7.6, 11.4, 6.2);
  keyLight.castShadow = !isSoftwareGl;
  keyLight.shadow.mapSize.width = 2048;
  keyLight.shadow.mapSize.height = 2048;
  keyLight.shadow.camera.near = 2;
  keyLight.shadow.camera.far = 30;
  keyLight.shadow.camera.left = -6.2;
  keyLight.shadow.camera.right = 6.2;
  keyLight.shadow.camera.top = 6.2;
  keyLight.shadow.camera.bottom = -6.2;
  keyLight.shadow.bias = -0.0004;
  keyLight.shadow.normalBias = 0.025;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x5eb8ff, initialDark ? 2.65 : 1.15);
  rimLight.position.set(-8.2, 5.5, -8.4);
  scene.add(rimLight);

  const [f7x, f7z] = squareToWorld(5, 6);
  const [c4x, c4z] = squareToWorld(2, 3);
  const [d3x, d3z] = squareToWorld(3, 2);
  const [h5x, h5z] = squareToWorld(7, 4);
  const [g7x, g7z] = squareToWorld(6, 6);
  const [e8x, e8z] = squareToWorld(4, 7);

  const impactLight = new THREE.PointLight(0xffbe68, 0, 18, 1.45);
  impactLight.position.set(f7x, 1.35, f7z);
  scene.add(impactLight);

  const softboxLights: THREE.RectAreaLight[] = [];
  if (!isSoftwareGl) {
    RectAreaLightUniformsLib.init();
    const stripA = new THREE.RectAreaLight(0xffe9c7, 3.8, 9.5, 1.2);
    stripA.position.set(0, 5.6, -5.8);
    stripA.lookAt(0, 0.2, 0);
    scene.add(stripA);
    softboxLights.push(stripA);

    const stripB = new THREE.RectAreaLight(0x69b8ff, 2.8, 6.8, 1.1);
    stripB.position.set(-6.5, 3.4, 2.2);
    stripB.lookAt(0, 0.5, 0);
    scene.add(stripB);
    softboxLights.push(stripB);
  }

  // --- Seamless Stage Table & Brass Ring ---
  const tableGeo = new THREE.CircleGeometry(48, 64);
  tableGeo.rotateX(-Math.PI / 2);
  const tableMat = new THREE.MeshStandardMaterial({
    color: initialDark ? _tableDark.clone() : _tableLight.clone(),
    roughness: 0.3,
    metalness: 0.24,
  });
  const tableMesh = new THREE.Mesh(tableGeo, tableMat);
  tableMesh.position.y = -0.34;
  tableMesh.receiveShadow = true;
  scene.add(tableMesh);

  const floorRingGeo = new THREE.RingGeometry(6.35, 6.46, 96);
  floorRingGeo.rotateX(-Math.PI / 2);
  const floorRingMat = new THREE.MeshStandardMaterial({
    color: 0xd0a85b,
    metalness: 0.92,
    roughness: 0.22,
    transparent: true,
    opacity: 0.45,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const floorRing = new THREE.Mesh(floorRingGeo, floorRingMat);
  floorRing.position.y = -0.335;
  scene.add(floorRing);

  // --- Honed Marble Chessboard & Brushed Brass Frame ---
  const boardGroup = new THREE.Group();
  scene.add(boardGroup);

  const sqGeo = new THREE.BoxGeometry(0.992, 0.16, 0.992);
  const lightSqMat = new THREE.MeshPhysicalMaterial({
    map: textures.lightSquareMap,
    roughnessMap: textures.squareRoughnessMap,
    bumpMap: textures.squareBumpMap,
    bumpScale: 0.008,
    roughness: 0.24,
    metalness: 0.06,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const darkSqMat = new THREE.MeshPhysicalMaterial({
    map: textures.darkSquareMap,
    roughnessMap: textures.squareRoughnessMap,
    bumpMap: textures.squareBumpMap,
    bumpScale: 0.008,
    roughness: 0.2,
    metalness: 0.18,
    clearcoat: 0.95,
    clearcoatRoughness: 0.1,
  });

  const lightSquares = new THREE.InstancedMesh(sqGeo, lightSqMat, 32);
  const darkSquares = new THREE.InstancedMesh(sqGeo, darkSqMat, 32);
  lightSquares.receiveShadow = true;
  darkSquares.receiveShadow = true;
  let li = 0;
  let di = 0;
  for (let file = 0; file < 8; file++) {
    for (let rank = 0; rank < 8; rank++) {
      const [wx, wz] = squareToWorld(file, rank);
      _dummy.position.set(wx, -0.08, wz);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      if ((file + rank) % 2 === 1) lightSquares.setMatrixAt(li++, _dummy.matrix);
      else darkSquares.setMatrixAt(di++, _dummy.matrix);
    }
  }
  lightSquares.instanceMatrix.needsUpdate = true;
  darkSquares.instanceMatrix.needsUpdate = true;
  lightSquares.computeBoundingSphere();
  darkSquares.computeBoundingSphere();
  boardGroup.add(lightSquares, darkSquares);

  const plinthGeo = new THREE.BoxGeometry(8.88, 0.22, 8.88);
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x111622, roughness: 0.32, metalness: 0.3 });
  const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
  plinthMesh.position.y = -0.23;
  plinthMesh.castShadow = true;
  plinthMesh.receiveShadow = true;
  boardGroup.add(plinthMesh);

  const brassMat = new THREE.MeshStandardMaterial({
    map: textures.brassFrameMap,
    roughnessMap: textures.brassRoughnessMap,
    color: 0xe0bc72,
    metalness: 0.94,
    roughness: 0.22,
  });
  const railHGeo = new THREE.BoxGeometry(8.92, 0.2, 0.44);
  const railVGeo = new THREE.BoxGeometry(0.44, 0.2, 8.04);
  const railCoords: Array<[THREE.BoxGeometry, number, number]> = [
    [railHGeo, 0, -4.24],
    [railHGeo, 0, 4.24],
    [railVGeo, -4.24, 0],
    [railVGeo, 4.24, 0],
  ];
  railCoords.forEach(([g, x, z]) => {
    const r = new THREE.Mesh(g, brassMat);
    r.position.set(x, -0.095, z);
    r.castShadow = true;
    r.receiveShadow = true;
    boardGroup.add(r);
  });

  // --- Shared Pieces & Midgame Battlefield ---
  const pieceGeos = createSharedPieceGeometries();
  const pieceMats = createPieceMaterials();
  const shadowGeo = new THREE.PlaneGeometry(0.96, 0.96);
  shadowGeo.rotateX(-Math.PI / 2);
  const contactShadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadowMap,
    transparent: true,
    depthWrite: false,
    opacity: 0.72,
  });

  const addPiece = (kind: PieceKind, side: PieceSide, file: number, rank: number) => {
    const mesh = buildChessPieceGroup(kind, side, pieceGeos, pieceMats);
    const [wx, wz] = squareToWorld(file, rank);
    mesh.position.set(wx, 0, wz);
    scene.add(mesh);
    const shadow = new THREE.Mesh(shadowGeo, contactShadowMat);
    shadow.position.set(wx, 0.004, wz);
    scene.add(shadow);
    return { mesh, shadow };
  };

  // Hero animated actors (TWO quick continuous moves -> Sword Checkmate Strike!)
  const whiteBishop = addPiece('bishop', 'white', 3, 2);   // Move 1: d3 -> c4!
  const blackRookDef = addPiece('rook', 'black', 6, 6);    // Move 2: g7 -> f7!
  const whiteQueen = addPiece('queen', 'white', 7, 4);     // Strike: h5 -> f7# (sword cleave!)
  const blackKing = addPiece('king', 'black', 4, 7);       // e8 topples onto empty e7!

  const supportingLayout: Array<[PieceKind, PieceSide, number, number]> = [
    ['knight', 'white', 6, 5],
    ['rook', 'white', 3, 1],
    ['king', 'white', 6, 0],
    ['pawn', 'white', 4, 3],
    ['pawn', 'white', 5, 1],
    ['pawn', 'white', 6, 2],
    ['pawn', 'white', 7, 1],
    ['queen', 'black', 3, 7],
    ['bishop', 'black', 5, 7],
    ['knight', 'black', 2, 5],
    ['pawn', 'black', 4, 4],
    ['pawn', 'black', 7, 5],
    ['pawn', 'black', 3, 5],
  ];
  supportingLayout.forEach(([k, s, f, r]) => addPiece(k, s, f, r));

  // Captured pieces framing the midgame battlefield
  const fallenProps: Array<[PieceKind, PieceSide, number, number, number, number]> = [
    ['pawn', 'white', -5.2, -1.6, 1.48, 0.4],
    ['bishop', 'black', 5.3, 1.2, 1.5, -0.7],
    ['knight', 'white', 5.15, -2.5, 1.45, 1.1],
    ['pawn', 'black', -5.1, 2.2, 1.48, -1.2],
  ];
  fallenProps.forEach(([kind, side, x, z, rx, rz]) => {
    const g = buildChessPieceGroup(kind, side, pieceGeos, pieceMats);
    g.position.set(x, -0.04, z);
    g.rotation.set(rx, rz, 0);
    scene.add(g);
  });

  // --- Forged Sword + Dual Interlocking Slash Ribbons ---
  const sword = createQueenSwordRig();
  whiteQueen.mesh.add(sword.pivot);
  sword.pivot.position.set(0.42, 0.88, -0.06);
  sword.pivot.rotation.set(-0.22, 0.25, -0.45);
  scene.add(sword.slashMain, sword.slashCounter);

  // --- Move 1 & Move 2 Landing Pulse Rings ---
  const pulseGeo = new THREE.RingGeometry(0.24, 0.38, 48);
  pulseGeo.rotateX(-Math.PI / 2);
  const pulse1Mat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.0, 1.9, 3.0),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const pulse1 = new THREE.Mesh(pulseGeo, pulse1Mat);
  pulse1.position.set(c4x, 0.016, c4z);
  scene.add(pulse1);

  const pulse2Mat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.4, 1.65, 0.75),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const pulse2 = new THREE.Mesh(pulseGeo, pulse2Mat);
  pulse2.position.set(f7x, 0.016, f7z);
  scene.add(pulse2);

  // --- Ground Molten Impact Crack Sigil on f7 ---
  const crackGeo = new THREE.PlaneGeometry(2.65, 2.65);
  crackGeo.rotateX(-Math.PI / 2);
  const crackMat = new THREE.MeshBasicMaterial({
    map: textures.impactCrackMap,
    color: new THREE.Color(2.4, 1.9, 1.25),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const crackMesh = new THREE.Mesh(crackGeo, crackMat);
  crackMesh.position.set(f7x, 0.011, f7z);
  scene.add(crackMesh);

  // --- Expanding Volumetric Marble Dust Smoke Ring ---
  const dustRingGeo = new THREE.RingGeometry(0.28, 1.18, 64);
  dustRingGeo.rotateX(-Math.PI / 2);
  const dustRingMat = new THREE.ShaderMaterial({
    uniforms: { uOpacity: { value: 0 }, uColor: { value: new THREE.Color('#9ab3d1') } },
    vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `
      uniform float uOpacity; uniform vec3 uColor; varying vec2 vUv;
      void main() {
        float r = length(vUv - 0.5) * 2.0;
        float band = smoothstep(0.25, 0.65, r) * smoothstep(1.0, 0.68, r);
        gl_FragColor = vec4(uColor, band * uOpacity);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const dustRing = new THREE.Mesh(dustRingGeo, dustRingMat);
  dustRing.position.set(f7x, 0.035, f7z);
  scene.add(dustRing);

  // --- 30 Faceted Obsidian & Copper-Gold Shattering Shards ---
  const shardGeo = new THREE.OctahedronGeometry(0.16, 0);
  const shardObsidianMat = new THREE.MeshPhysicalMaterial({
    color: 0x151b27,
    metalness: 0.48,
    roughness: 0.18,
    clearcoat: 0.92,
    emissive: 0x6e3a10,
    emissiveIntensity: 0.45,
  });
  const shardGoldMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 1.85, 0.72) });
  const shards: ShardState[] = [];
  for (let i = 0; i < 30; i++) {
    const mesh = new THREE.Mesh(shardGeo, i % 4 === 0 ? shardGoldMat : shardObsidianMat);
    mesh.scale.set(0.5 + Math.random() * 1.15, 0.65 + Math.random() * 1.55, 0.4 + Math.random() * 0.9);
    mesh.visible = false;
    mesh.castShadow = true;
    scene.add(mesh);

    const ang = (i / 30) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
    const spd = 2.1 + Math.random() * 5.2;
    shards.push({
      mesh,
      ox: (Math.random() - 0.5) * 0.25,
      oy: 0.14 + Math.random() * 0.8,
      oz: (Math.random() - 0.5) * 0.25,
      vx: Math.cos(ang) * spd - 0.9,
      vy: 2.3 + Math.random() * 4.8,
      vz: Math.sin(ang) * spd - 1.1,
      rx: Math.random() * Math.PI,
      ry: Math.random() * Math.PI,
      rz: Math.random() * Math.PI,
      vrx: (Math.random() - 0.5) * 15,
      vry: (Math.random() - 0.5) * 15,
      vrz: (Math.random() - 0.5) * 15,
    });
  }

  // --- Twin Shockwave Rings & Luminous Diagonal Laser ---
  const shockGeo = new THREE.RingGeometry(0.18, 0.36, 64);
  shockGeo.rotateX(-Math.PI / 2);
  const shockMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.6, 1.8, 0.8),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const shockRing = new THREE.Mesh(shockGeo, shockMat);
  shockRing.position.set(f7x, 0.02, f7z);
  scene.add(shockRing);

  const shockCyanMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.0, 2.0, 3.2),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const shockCyan = new THREE.Mesh(shockGeo, shockCyanMat);
  shockCyan.position.set(f7x, 0.026, f7z);
  scene.add(shockCyan);

  const diagLen = Math.hypot(f7x - c4x, f7z - c4z);
  const diagGeo = new THREE.PlaneGeometry(0.08, diagLen);
  diagGeo.rotateX(-Math.PI / 2);
  const diagMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.2, 2.1, 3.1),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const diagBeam = new THREE.Mesh(diagGeo, diagMat);
  diagBeam.position.set((c4x + f7x) * 0.5, 0.015, (c4z + f7z) * 0.5);
  diagBeam.rotation.y = Math.atan2(f7x - c4x, f7z - c4z);
  scene.add(diagBeam);

  // --- 72 Velocity-Stretched Glowing Comet Spark Streaks (InstancedMesh) ---
  const SPARK_COUNT = 72;
  const sparkGeo = new THREE.ConeGeometry(0.026, 0.42, 5);
  const sparkMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(3.0, 2.1, 0.95),
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const sparkMesh = new THREE.InstancedMesh(sparkGeo, sparkMat, SPARK_COUNT);
  sparkMesh.frustumCulled = false;
  const sparks: SparkStreak[] = [];
  for (let i = 0; i < SPARK_COUNT; i++) {
    sparks.push({ x: 0, y: -10, z: 0, vx: 0, vy: 0, vz: 0, life: 0, maxLife: 1, scale: 1 });
    _dummy.position.set(0, -10, 0);
    _dummy.scale.setScalar(0.001);
    _dummy.updateMatrix();
    sparkMesh.setMatrixAt(i, _dummy.matrix);
  }
  sparkMesh.instanceMatrix.needsUpdate = true;
  scene.add(sparkMesh);

  // --- Ambient Floating Cathedral Motes ---
  const MOTE_COUNT = 130;
  const mPos = new Float32Array(MOTE_COUNT * 3);
  const motes: AmbientMote[] = [];
  for (let i = 0; i < MOTE_COUNT; i++) {
    const px = (Math.random() - 0.5) * 14;
    const py = 0.35 + Math.random() * 5.8;
    const pz = (Math.random() - 0.5) * 14;
    motes.push({ x: px, y: py, z: pz, baseY: py, phase: Math.random() * Math.PI * 2, speed: 0.32 + Math.random() * 0.5 });
    mPos[i * 3] = px;
    mPos[i * 3 + 1] = py;
    mPos[i * 3 + 2] = pz;
  }
  const mGeo = new THREE.BufferGeometry();
  mGeo.setAttribute('position', new THREE.BufferAttribute(mPos, 3));
  const mMat = new THREE.PointsMaterial({
    map: textures.particleGlowMap,
    color: new THREE.Color(1.4, 1.8, 2.2),
    size: 0.14,
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const motePoints = new THREE.Points(mGeo, mMat);
  motePoints.frustumCulled = false;
  scene.add(motePoints);

  let sparksTriggered = false;
  let lastTimeline = 0;

  const fireSparks = () => {
    for (let i = 0; i < SPARK_COUNT; i++) {
      const sp = sparks[i];
      const ang = Math.random() * Math.PI * 2;
      const spd = 2.6 + Math.random() * 6.8;
      sp.x = f7x + (Math.random() - 0.5) * 0.2;
      sp.y = 0.35 + Math.random() * 0.65;
      sp.z = f7z + (Math.random() - 0.5) * 0.2;
      sp.vx = Math.cos(ang) * spd;
      sp.vy = 2.2 + Math.random() * 5.8;
      sp.vz = Math.sin(ang) * spd;
      sp.maxLife = 0.75 + Math.random() * 0.85;
      sp.life = sp.maxLife;
      sp.scale = 0.65 + Math.random() * 1.1;
    }
  };

  // --- Single-Take Continuous Camera Whip tracking Move 1 -> Move 2 -> Sword Cleave -> Name Reveal ---
  const camPosCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(3.4, 2.05, 4.1),    // 0.0: Opening angle catching White Bishop (d3) & Queen blade
      new THREE.Vector3(1.15, 2.3, 2.9),    // 0.2: Follows Bishop d3 -> c4 lock-on!
      new THREE.Vector3(4.65, 2.1, -0.15),  // 0.4: Smooth whip to Rook blocking g7 -> f7
      new THREE.Vector3(3.6, 1.48, -0.02),  // 0.6: Low dramatic lunge angle behind Queen sword!
      new THREE.Vector3(2.65, 1.38, 0.22),  // 0.72: Tight cleave impact frame!
      new THREE.Vector3(0.4, 1.92, -0.2),   // 0.86: Sweeps past flying shards & falling King
      new THREE.Vector3(3.9, 3.05, -0.5),   // 1.00: Grand teal/gold hero tableau
    ],
    false,
    'catmullrom',
    0.45
  );

  const camLookCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(0.5, 0.68, 0.1),
      new THREE.Vector3(0.1, 0.65, -0.95),
      new THREE.Vector3(1.55, 0.78, -2.35),
      new THREE.Vector3(1.5, 0.86, -2.48),
      new THREE.Vector3(1.38, 0.78, -2.52),
      new THREE.Vector3(0.95, 0.62, -2.7),
      new THREE.Vector3(1.08, 0.76, -2.45),
    ],
    false,
    'catmullrom',
    0.45
  );

  let themeBlend = initialDark ? 1 : 0;

  const resize = (width: number, height: number) => {
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    if (composer) composer.setSize(w, h);
    if (bloomPass) bloomPass.resolution.set(w, h);
  };
  resize(initW, initH);

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  const update = (
    timelineSec: number,
    elapsedSec: number,
    dt: number,
    isDark: boolean,
    pointerX: number,
    pointerY: number
  ) => {
    if (timelineSec < lastTimeline - 0.5) {
      sparksTriggered = false;
      shards.forEach((s) => { s.mesh.visible = false; });
      for (let i = 0; i < SPARK_COUNT; i++) {
        sparks[i].life = 0;
        _dummy.position.set(0, -10, 0);
        _dummy.scale.setScalar(0.001);
        _dummy.updateMatrix();
        sparkMesh.setMatrixAt(i, _dummy.matrix);
      }
      sparkMesh.instanceMatrix.needsUpdate = true;
    }
    lastTimeline = timelineSec;

    // Smooth theme blending
    themeBlend += ((isDark ? 1 : 0) - themeBlend) * Math.min(1, dt * 5);
    const bgCol = scene.background as THREE.Color;
    bgCol.copy(_bgLight).lerp(_bgDark, themeBlend);
    fog.color.copy(bgCol);
    fog.density = THREE.MathUtils.lerp(0.03, 0.042, themeBlend);
    tableMat.color.copy(_tableLight).lerp(_tableDark, themeBlend);
    pieceMats.whiteBody.color.copy(_whitePieceLight).lerp(_whitePieceDark, themeBlend);
    pieceMats.blackBody.color.copy(_blackPieceLight).lerp(_blackPieceDark, themeBlend);
    hemiLight.intensity = THREE.MathUtils.lerp(0.92, 0.56, themeBlend);
    keyLight.intensity = THREE.MathUtils.lerp(2.35, 3.2, themeBlend);
    rimLight.intensity = THREE.MathUtils.lerp(1.15, 2.65, themeBlend);
    renderer.toneMappingExposure = THREE.MathUtils.lerp(1.04, 1.16, themeBlend);
    skyMat.uniforms.uDark.value = themeBlend;
    shaftWarmMat.uniforms.uOpacity.value = THREE.MathUtils.lerp(0.035, 0.12, themeBlend);
    shaftCoolMat.uniforms.uOpacity.value = THREE.MathUtils.lerp(0.04, 0.145, themeBlend);
    if (gradePass) gradePass.uniforms.uDark.value = themeBlend;

    // --- QUICK MOVE 1: White Bishop d3 -> c4 (locks onto f7 diagonal!) ---
    if (timelineSec < CHESS_MOVE1_START) {
      whiteBishop.mesh.position.set(d3x, 0, d3z);
      whiteBishop.shadow.position.set(d3x, 0.004, d3z);
      pulse1Mat.opacity = 0;
    } else if (timelineSec < CHESS_MOVE1_END) {
      const u = easeInOutCubic((timelineSec - CHESS_MOVE1_START) / (CHESS_MOVE1_END - CHESS_MOVE1_START));
      const bx = THREE.MathUtils.lerp(d3x, c4x, u);
      const bz = THREE.MathUtils.lerp(d3z, c4z, u);
      const by = Math.sin(u * Math.PI) * 0.52;
      whiteBishop.mesh.position.set(bx, by, bz);
      whiteBishop.mesh.rotation.z = Math.sin(u * Math.PI) * 0.18;
      whiteBishop.shadow.position.set(bx, 0.004, bz);
      pulse1Mat.opacity = 0;
    } else {
      whiteBishop.mesh.position.set(c4x, 0, c4z);
      whiteBishop.mesh.rotation.set(0, 0, 0);
      whiteBishop.shadow.position.set(c4x, 0.004, c4z);
      const p1Age = timelineSec - CHESS_MOVE1_END;
      if (p1Age < 0.7) {
        const pn = p1Age / 0.7;
        pulse1.scale.setScalar(1 + easeOutExpo(pn) * 3.8);
        pulse1Mat.opacity = (1 - pn) * 0.85;
      } else {
        pulse1Mat.opacity = 0;
      }
    }

    // --- QUICK MOVE 2: Black Rook g7 -> f7 (rushes to shield King!) ---
    if (timelineSec < CHESS_IMPACT_TIME) {
      blackRookDef.mesh.visible = true;
      blackRookDef.shadow.visible = true;
      if (timelineSec < CHESS_MOVE2_START) {
        blackRookDef.mesh.position.set(g7x, 0, g7z);
        blackRookDef.shadow.position.set(g7x, 0.004, g7z);
        pulse2Mat.opacity = 0;
      } else if (timelineSec < CHESS_MOVE2_END) {
        const u = easeInOutCubic((timelineSec - CHESS_MOVE2_START) / (CHESS_MOVE2_END - CHESS_MOVE2_START));
        const rx = THREE.MathUtils.lerp(g7x, f7x, u);
        const rz = THREE.MathUtils.lerp(g7z, f7z, u);
        blackRookDef.mesh.position.set(rx, Math.sin(u * Math.PI) * 0.42, rz);
        blackRookDef.shadow.position.set(rx, 0.004, rz);
        pulse2Mat.opacity = 0;
      } else {
        blackRookDef.mesh.position.set(f7x, 0, f7z);
        blackRookDef.shadow.position.set(f7x, 0.004, f7z);
        const p2Age = timelineSec - CHESS_MOVE2_END;
        if (p2Age < 0.55) {
          const pn = p2Age / 0.55;
          pulse2.scale.setScalar(1 + easeOutExpo(pn) * 3.2);
          pulse2Mat.opacity = (1 - pn) * 0.75;
        } else {
          pulse2Mat.opacity = 0;
        }
      }
    } else {
      blackRookDef.mesh.visible = false;
      blackRookDef.shadow.visible = false;
      pulse2Mat.opacity = 0;
    }

    // --- CHECKMATE SWORD STRIKE: White Queen h5 -> f7# ---
    let queenX = h5x;
    let queenZ = h5z;
    let queenY = 0;
    let swordRotX = -0.22;
    let swordRotY = 0.25;
    let swordRotZ = -0.45;
    let edgeGlow = 0.35;
    let slashMainOp = 0;
    let slashMainProg = 0;
    let slashCounterOp = 0;
    let slashCounterProg = 0;
    let arcStrength = 0;

    if (timelineSec < CHESS_LUNGE_START) {
      swordRotZ = -0.45 + Math.sin(elapsedSec * 2.4) * 0.05;
      edgeGlow = 0.42 + 0.14 * Math.sin(elapsedSec * 5.0);
      arcStrength = THREE.MathUtils.smoothstep(timelineSec, 0.65, CHESS_LUNGE_START) * 0.55;
    } else if (timelineSec < CHESS_IMPACT_TIME) {
      const u = Math.min(1, (timelineSec - CHESS_LUNGE_START) / (CHESS_IMPACT_TIME - CHESS_LUNGE_START));
      const moveEase = easeInOutCubic(Math.min(1, u * 1.04));
      queenX = THREE.MathUtils.lerp(h5x, f7x + 0.16, moveEase);
      queenZ = THREE.MathUtils.lerp(h5z, f7z + 0.16, moveEase);
      queenY = Math.sin(moveEase * Math.PI) * 0.96;
      whiteQueen.mesh.rotation.x = -0.2 * Math.sin(u * Math.PI);
      whiteQueen.mesh.rotation.z = 0.18 * Math.sin(u * Math.PI);
      arcStrength = 0.95;

      if (u < 0.7) {
        const w = u / 0.7;
        swordRotX = THREE.MathUtils.lerp(-0.22, -1.32, easeInOutCubic(w));
        swordRotZ = THREE.MathUtils.lerp(-0.45, -1.1, easeInOutCubic(w));
        edgeGlow = THREE.MathUtils.lerp(0.5, 2.5, w);
      } else {
        const sw = (u - 0.7) / 0.3;
        swordRotX = THREE.MathUtils.lerp(-1.32, 1.42, sw * sw);
        swordRotZ = THREE.MathUtils.lerp(-1.1, 0.88, sw * sw);
        edgeGlow = 2.8 + sw * 2.2;
        slashMainOp = Math.min(1, sw * 2.4);
        slashMainProg = 0.25 + sw * 0.65;
        slashCounterOp = Math.min(0.9, sw * 2.0);
        slashCounterProg = 0.15 + sw * 0.68;
      }
    } else {
      const after = timelineSec - CHESS_IMPACT_TIME;
      const settle = easeOutExpo(Math.min(1, after / 0.5));
      queenX = THREE.MathUtils.lerp(f7x + 0.16, f7x, settle);
      queenZ = THREE.MathUtils.lerp(f7z + 0.16, f7z, settle);
      queenY = 0;
      whiteQueen.mesh.rotation.set(0, 0, 0);

      swordRotX = THREE.MathUtils.lerp(1.42, 0.2, easeOutExpo(Math.min(1, after / 0.65)));
      swordRotZ = THREE.MathUtils.lerp(0.88, -0.32, easeOutExpo(Math.min(1, after / 0.65)));
      swordRotY = THREE.MathUtils.lerp(0.25, 0.66, easeOutExpo(Math.min(1, after / 0.65)));
      edgeGlow = 0.55 + Math.exp(-after * 3.2) * 4.2;
      arcStrength = Math.exp(-after * 2.2) * 0.85;

      if (after < 0.72) {
        slashMainOp = (1 - after / 0.72) * 1.1;
        slashMainProg = Math.min(1.2, 0.9 + after * 0.5);
        slashCounterOp = Math.max(0, (1 - after / 0.55) * 0.95);
        slashCounterProg = Math.min(1.18, 0.82 + after * 0.62);
      }
    }

    whiteQueen.mesh.position.set(queenX, queenY, queenZ);
    whiteQueen.shadow.position.set(queenX, 0.004, queenZ);
    whiteQueen.shadow.scale.set(1 + queenY * 0.45, 1 + queenY * 0.45, 1);
    sword.pivot.rotation.set(swordRotX, swordRotY, swordRotZ);
    sword.edgeMat.opacity = Math.min(1, edgeGlow * 0.34);
    sword.edgeMat.color.setRGB(1.8 + edgeGlow * 0.55, 1.45 + edgeGlow * 0.42, 0.82 + edgeGlow * 0.45);

    // Update crackling blade lightning bolts hugging the steel blade
    if (arcStrength > 0.02) {
      const segs = sword.energyArcPositions.length / 3;
      for (let i = 0; i < segs; i++) {
        const u = i / (segs - 1);
        const jitter = Math.sin(u * Math.PI) * 0.14 * arcStrength;
        sword.energyArcPositions[i * 3] = Math.sin(elapsedSec * 42 + i * 2.3) * jitter;
        sword.energyArcPositions[i * 3 + 1] = 0.1 + u * sword.bladeLength;
        sword.energyArcPositions[i * 3 + 2] = Math.cos(elapsedSec * 37 + i * 1.9) * jitter * 0.6;
      }
      sword.energyArcLine.geometry.attributes.position.needsUpdate = true;
      sword.energyArcMat.opacity = arcStrength;
    } else {
      sword.energyArcMat.opacity = 0;
    }

    sword.slashMain.position.set(f7x + 0.08, 0.88, f7z + 0.08);
    sword.slashMain.rotation.set(0.42, 0.92, -0.38);
    sword.slashMainMat.uniforms.uProgress.value = slashMainProg;
    sword.slashMainMat.uniforms.uOpacity.value = slashMainOp;

    sword.slashCounter.position.set(f7x + 0.04, 0.94, f7z + 0.04);
    sword.slashCounter.rotation.set(-0.34, 1.15, 0.52);
    sword.slashCounterMat.uniforms.uProgress.value = slashCounterProg;
    sword.slashCounterMat.uniforms.uOpacity.value = slashCounterOp;

    // --- Impact VFX: Fracture Cracks, Dust Smoke Ring, Dual Shockwaves, Shards & Stretched Comet Sparks ---
    const beamIn = THREE.MathUtils.smoothstep(timelineSec, CHESS_MOVE1_END - 0.1, CHESS_MOVE1_END + 0.18);
    const beamOut = 1 - THREE.MathUtils.smoothstep(timelineSec, CHESS_IMPACT_TIME + 0.25, CHESS_IMPACT_TIME + 1.0);
    diagMat.opacity = beamIn * beamOut * 0.62;

    if (timelineSec >= CHESS_IMPACT_TIME) {
      if (!sparksTriggered) {
        sparksTriggered = true;
        fireSparks();
      }
      const age = timelineSec - CHESS_IMPACT_TIME;
      const n = Math.min(1, age / 1.2);
      const ease = easeOutExpo(n);

      shockRing.scale.setScalar(1 + ease * 11.2);
      shockMat.opacity = (1 - n) * 0.95;
      shockCyan.scale.setScalar(1 + ease * 7.4);
      shockCyanMat.opacity = (1 - n) * 0.88;

      dustRing.scale.setScalar(0.8 + ease * 4.8);
      dustRingMat.uniforms.uOpacity.value = (1 - n) * (isDark ? 0.36 : 0.22);

      crackMat.opacity = Math.min(1, age * 14) * Math.max(0.28, Math.exp(-age * 0.45));
      impactLight.intensity = 14 * Math.exp(-age * 2.2) + 2.8;

      if (bloomPass) {
        bloomPass.strength = 0.52 + Math.exp(-age * 4.2) * 1.18;
      }
      if (gradePass) {
        gradePass.uniforms.uAberration.value = Math.exp(-age * 8.5) * 0.026;
        gradePass.uniforms.uFlareStrength.value = 0.28 + Math.exp(-age * 3.8) * 1.15;
      }

      // Faceted shards tumbling across marble
      for (let i = 0; i < shards.length; i++) {
        const s = shards[i];
        s.mesh.visible = true;
        let py = s.oy + s.vy * age + 0.5 * -11.5 * age * age;
        const px = s.ox + s.vx * age * (py > 0.04 ? 1 : 0.72);
        const pz = s.oz + s.vz * age * (py > 0.04 ? 1 : 0.72);
        if (py < 0.06) py = 0.06 + Math.abs(Math.sin(age * 8 + i)) * Math.exp(-age * 2.8) * 0.16;
        s.mesh.position.set(f7x + px, py, f7z + pz);
        const dampRot = py <= 0.09 ? Math.exp(-age * 1.4) : 1;
        s.mesh.rotation.set(s.rx + s.vrx * age * dampRot, s.ry + s.vry * age * dampRot, s.rz + s.vrz * age * dampRot);
      }

      // Update velocity-stretched comet spark streaks oriented along trajectory!
      for (let i = 0; i < SPARK_COUNT; i++) {
        const sp = sparks[i];
        if (sp.life <= 0) {
          _sparkScale.set(0.001, 0.001, 0.001);
          _sparkPos.set(0, -10, 0);
          _sparkMat.compose(_sparkPos, _sparkQuat, _sparkScale);
          sparkMesh.setMatrixAt(i, _sparkMat);
          continue;
        }
        sp.life -= dt;
        sp.vy -= 9.5 * dt;
        sp.x += sp.vx * dt;
        sp.y += sp.vy * dt;
        sp.z += sp.vz * dt;
        if (sp.y < 0.05) {
          sp.y = 0.05;
          sp.vy = -sp.vy * 0.35;
          sp.vx *= 0.72;
          sp.vz *= 0.72;
        }
        const spd = Math.max(0.05, Math.hypot(sp.vx, sp.vy, sp.vz));
        _sparkDir.set(sp.vx / spd, sp.vy / spd, sp.vz / spd);
        _sparkQuat.setFromUnitVectors(_upAxis, _sparkDir);
        const fade = Math.max(0.001, sp.life / sp.maxLife);
        _sparkScale.set(fade * sp.scale * 0.9, fade * sp.scale * (0.65 + spd * 0.22), fade * sp.scale * 0.9);
        _sparkPos.set(sp.x, sp.y, sp.z);
        _sparkMat.compose(_sparkPos, _sparkQuat, _sparkScale);
        sparkMesh.setMatrixAt(i, _sparkMat);
      }
      sparkMesh.instanceMatrix.needsUpdate = true;
    } else {
      shockMat.opacity = 0;
      shockCyanMat.opacity = 0;
      dustRingMat.uniforms.uOpacity.value = 0;
      crackMat.opacity = 0;
      impactLight.intensity = beamIn * 1.4;
      if (bloomPass) {
        bloomPass.strength = THREE.MathUtils.lerp(0.46, 0.8, THREE.MathUtils.smoothstep(timelineSec, CHESS_LUNGE_START, CHESS_IMPACT_TIME));
      }
      if (gradePass) {
        gradePass.uniforms.uAberration.value = 0;
        gradePass.uniforms.uFlareStrength.value = 0.22 + arcStrength * 0.35;
      }
    }
    if (gradePass) gradePass.uniforms.uTime.value = elapsedSec;

    // --- Black King Topples Forward onto empty e7 ---
    if (timelineSec < CHESS_TOPPLE_START) {
      blackKing.mesh.position.set(e8x, 0, e8z);
      blackKing.mesh.rotation.set(0, 0, 0);
      blackKing.shadow.position.set(e8x, 0.004, e8z);
      blackKing.shadow.scale.set(1, 1, 1);
    } else {
      const fallU = Math.min(1, (timelineSec - CHESS_TOPPLE_START) / (CHESS_TOPPLE_END - CHESS_TOPPLE_START));
      const e = easeKingFall(fallU);
      const angle = e * (Math.PI * 0.455);
      blackKing.mesh.rotation.set(angle, 0.2 * e, 0);
      blackKing.mesh.position.set(e8x, Math.sin(angle) * 0.405, e8z + Math.sin(angle) * 0.09);
      blackKing.shadow.position.set(e8x, 0.004, e8z + Math.sin(angle) * 0.65);
      blackKing.shadow.scale.set(1.05, 1.0 + Math.sin(angle) * 1.0, 1);
    }

    // --- Ambient Cathedral Floating Motes ---
    const mAttr = mGeo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < MOTE_COUNT; i++) {
      const m = motes[i];
      m.y = m.baseY + Math.sin(elapsedSec * m.speed + m.phase) * 0.36;
      mAttr.setXYZ(i, m.x + Math.sin(elapsedSec * 0.16 + m.phase) * 0.12, m.y, m.z);
    }
    mAttr.needsUpdate = true;

    // --- Continuous Single-Take Camera Whip ---
    const camU = Math.min(1, timelineSec / CHESS_TIMELINE_END);
    camPosCurve.getPointAt(camU, _camPos);
    camLookCurve.getPointAt(camU, _camLook);

    if (timelineSec > CHESS_TIMELINE_END) {
      const over = timelineSec - CHESS_TIMELINE_END;
      const orbitA = over * 0.12;
      const cA = Math.cos(orbitA);
      const sA = Math.sin(orbitA);
      const dx = _camPos.x - _camLook.x;
      const dz = _camPos.z - _camLook.z;
      _camPos.x = _camLook.x + dx * cA - dz * sA;
      _camPos.z = _camLook.z + dx * sA + dz * cA;
      _camPos.y += Math.sin(over * 0.4) * 0.14;
    }

    if (timelineSec >= CHESS_IMPACT_TIME && timelineSec < CHESS_IMPACT_TIME + 0.52) {
      const decay = Math.exp(-(timelineSec - CHESS_IMPACT_TIME) * 8.0);
      _camPos.x += Math.sin(elapsedSec * 66) * 0.17 * decay;
      _camPos.y += Math.cos(elapsedSec * 52) * 0.12 * decay;
    }

    _camPos.x += pointerX * 0.34;
    _camPos.y += pointerY * 0.16;

    const targetFov =
      timelineSec < CHESS_IMPACT_TIME
        ? THREE.MathUtils.lerp(36, 29, THREE.MathUtils.smoothstep(timelineSec, 0.85, CHESS_IMPACT_TIME))
        : THREE.MathUtils.lerp(29, 39, THREE.MathUtils.smoothstep(timelineSec, CHESS_IMPACT_TIME, 3.0));
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
      camera.updateProjectionMatrix();
    }

    camera.position.copy(_camPos);
    camera.lookAt(_camLook);
    if (composer) composer.render();
    else renderer.render(scene, camera);
  };

  let pendingTimer = 0;
  let disposedFlag = false;

  const afterDraw = (cb: () => void) => {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!isSoftwareGl || typeof gl.fenceSync !== 'function') {
      cb();
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposedFlag) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) pendingTimer = window.setTimeout(poll, 5);
      else {
        if (sync) gl.deleteSync(sync);
        pendingTimer = window.setTimeout(cb, 80);
      }
    };
    pendingTimer = window.setTimeout(poll, 5);
  };

  const dispose = () => {
    disposedFlag = true;
    window.clearTimeout(pendingTimer);
    sword.dispose();
    textures.dispose();
    pieceGeos.dispose();
    pieceMats.dispose();
    skyGeo.dispose();
    skyMat.dispose();
    shaftGeo.dispose();
    shaftWarmMat.dispose();
    shaftCoolMat.dispose();
    tableGeo.dispose();
    tableMat.dispose();
    floorRingGeo.dispose();
    floorRingMat.dispose();
    sqGeo.dispose();
    lightSqMat.dispose();
    darkSqMat.dispose();
    plinthGeo.dispose();
    plinthMat.dispose();
    brassMat.dispose();
    railHGeo.dispose();
    railVGeo.dispose();
    shadowGeo.dispose();
    contactShadowMat.dispose();
    pulseGeo.dispose();
    pulse1Mat.dispose();
    pulse2Mat.dispose();
    crackGeo.dispose();
    crackMat.dispose();
    dustRingGeo.dispose();
    dustRingMat.dispose();
    shardGeo.dispose();
    shardObsidianMat.dispose();
    shardGoldMat.dispose();
    shockGeo.dispose();
    shockMat.dispose();
    shockCyanMat.dispose();
    diagGeo.dispose();
    diagMat.dispose();
    sparkGeo.dispose();
    sparkMat.dispose();
    mGeo.dispose();
    mMat.dispose();
    envRT.dispose();
    softboxLights.length = 0;
    composer?.dispose();
    renderer.dispose();
    if (renderer.domElement.parentNode === container) container.removeChild(renderer.domElement);
  };

  return { update, afterDraw, resize, dispose, isSoftwareGl };
}
