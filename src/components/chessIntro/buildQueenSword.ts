import * as THREE from 'three';

export interface QueenSwordRig {
  pivot: THREE.Group;
  edgeMat: THREE.MeshBasicMaterial;
  runeMat: THREE.MeshBasicMaterial;
  slashMain: THREE.Mesh;
  slashMainMat: THREE.ShaderMaterial;
  slashCounter: THREE.Mesh;
  slashCounterMat: THREE.ShaderMaterial;
  energyArcLine: THREE.Line;
  energyArcPositions: Float32Array;
  energyArcMat: THREE.LineBasicMaterial;
  bladeLength: number;
  dispose: () => void;
}

function createDiamondBladeGeometry(length: number, baseWidth: number, thickness: number): THREE.BufferGeometry {
  const segs = 14;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const y = t * length;
    const widthProfile =
      t < 0.78
        ? baseWidth * (1 - t * 0.22)
        : baseWidth * (0.8284 * (1 - (t - 0.78) / 0.22));
    const hw = Math.max(0.001, widthProfile * 0.5);
    const ht = Math.max(0.001, thickness * 0.5 * (1 - t * 0.86));

    positions.push(hw, y, 0, 0, y, ht, -hw, y, 0, 0, y, -ht);
    uvs.push(1, t, 0.5, t, 0, t, 0.5, t);

    if (i < segs) {
      const a = i * 4;
      const b = (i + 1) * 4;
      for (let f = 0; f < 4; f++) {
        const fn = (f + 1) % 4;
        indices.push(a + f, b + f, a + fn);
        indices.push(a + fn, b + f, b + fn);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createSlashArcGeometry(innerR: number, outerR: number, arcRad: number): THREE.BufferGeometry {
  const segs = 56;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const ang = -arcRad * 0.5 + u * arcRad;
    const widthCurve = Math.sin(u * Math.PI);
    const rOut = innerR + (outerR - innerR) * (0.28 + 0.72 * Math.pow(widthCurve, 0.65));

    positions.push(Math.cos(ang) * innerR, 0, Math.sin(ang) * innerR);
    positions.push(Math.cos(ang) * rOut, 0, Math.sin(ang) * rOut);
    uvs.push(u, 0, u, 1);

    if (i < segs) {
      const a = i * 2;
      indices.push(a, a + 1, a + 2);
      indices.push(a + 2, a + 1, a + 3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

function createCrossguardGeometry(): THREE.ExtrudeGeometry {
  const s = new THREE.Shape();
  s.moveTo(-0.34, 0.04);
  s.quadraticCurveTo(-0.18, -0.055, 0, -0.065);
  s.quadraticCurveTo(0.18, -0.055, 0.34, 0.04);
  s.lineTo(0.39, 0.1);
  s.quadraticCurveTo(0.19, 0.02, 0.06, 0.05);
  s.lineTo(0, 0.12);
  s.lineTo(-0.06, 0.05);
  s.quadraticCurveTo(-0.19, 0.02, -0.39, 0.1);
  s.closePath();

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.052,
    bevelEnabled: true,
    bevelThickness: 0.016,
    bevelSize: 0.013,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -0.026);
  geo.computeVertexNormals();
  return geo;
}

function createSlashMaterial(primaryHex: string, secondaryHex: string): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uProgress: { value: 0 },
      uOpacity: { value: 0 },
      uColorA: { value: new THREE.Color(primaryHex) },
      uColorB: { value: new THREE.Color(secondaryHex) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uProgress;
      uniform float uOpacity;
      uniform vec3 uColorA;
      uniform vec3 uColorB;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      void main() {
        float streak = 0.72 + 0.28 * sin(vUv.y * 28.0 + vUv.x * 14.0);
        float lead = smoothstep(uProgress - 0.62, uProgress, vUv.x) * (1.0 - smoothstep(uProgress, uProgress + 0.06, vUv.x));
        float radial = smoothstep(0.0, 0.26, vUv.y) * smoothstep(1.0, 0.88, vUv.y);
        float razor = smoothstep(0.76, 0.99, vUv.y);
        float n = hash(floor(vUv * vec2(48.0, 12.0)));
        vec3 col = mix(uColorB, uColorA, smoothstep(0.12, 0.78, vUv.y));
        col *= streak * (0.9 + 0.22 * n);
        vec3 hot = vec3(3.1, 2.95, 2.55);
        col = mix(col, hot, razor * 0.82 + smoothstep(uProgress - 0.14, uProgress, vUv.x) * 0.65);
        float alpha = lead * radial * uOpacity;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
}

export function createQueenSwordRig(): QueenSwordRig {
  const pivot = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];

  // Forged cool blue-steel Damascus blade contrasting warm burnished gold crossguard
  const steelMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#d2e0f0'),
    metalness: 0.96,
    roughness: 0.13,
    clearcoat: 0.9,
    clearcoatRoughness: 0.08,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e0b35e'),
    metalness: 0.96,
    roughness: 0.2,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#171a22'),
    metalness: 0.14,
    roughness: 0.76,
  });
  const edgeMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(2.2, 1.75, 0.92),
    transparent: true,
    opacity: 0.3,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const runeMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(1.4, 2.2, 3.0),
    transparent: true,
    opacity: 0.95,
  });
  disposables.push(steelMat, goldMat, leatherMat, edgeMat, runeMat);

  const bladeLength = 1.68;
  const bladeGeo = createDiamondBladeGeometry(bladeLength, 0.17, 0.058);
  const bladeMesh = new THREE.Mesh(bladeGeo, steelMat);
  bladeMesh.position.y = 0.06;
  bladeMesh.castShadow = true;
  pivot.add(bladeMesh);
  disposables.push(bladeGeo);

  const edgeGeo = createDiamondBladeGeometry(bladeLength + 0.04, 0.205, 0.032);
  const edgeMesh = new THREE.Mesh(edgeGeo, edgeMat);
  edgeMesh.position.y = 0.05;
  pivot.add(edgeMesh);
  disposables.push(edgeGeo);

  // Subtle sculpted fuller inlay glowing cool steel-gold
  const fullerGeo = new THREE.BoxGeometry(0.022, 0.92, 0.064);
  const fuller = new THREE.Mesh(fullerGeo, goldMat);
  fuller.position.y = 0.56;
  pivot.add(fuller);
  disposables.push(fullerGeo);

  const guardGeo = createCrossguardGeometry();
  const guardMesh = new THREE.Mesh(guardGeo, goldMat);
  guardMesh.position.y = 0.04;
  guardMesh.castShadow = true;
  pivot.add(guardMesh);
  disposables.push(guardGeo);

  // Ice-blue heart gem in crossguard creating crisp teal/gold complement
  const gemGeo = new THREE.OctahedronGeometry(0.05, 0);
  const gemMesh = new THREE.Mesh(gemGeo, runeMat);
  gemMesh.position.set(0, 0.04, 0);
  gemMesh.scale.set(0.85, 1.38, 0.9);
  pivot.add(gemMesh);
  disposables.push(gemGeo);

  const gripGeo = new THREE.CylinderGeometry(0.032, 0.028, 0.34, 14);
  const gripMesh = new THREE.Mesh(gripGeo, leatherMat);
  gripMesh.position.y = -0.15;
  pivot.add(gripMesh);
  disposables.push(gripGeo);

  const wireGeo = new THREE.TorusGeometry(0.034, 0.006, 6, 16);
  for (let i = 0; i < 4; i++) {
    const w = new THREE.Mesh(wireGeo, goldMat);
    w.position.y = -0.05 - i * 0.072;
    w.rotation.x = Math.PI / 2;
    pivot.add(w);
  }
  disposables.push(wireGeo);

  const pommelGeo = new THREE.OctahedronGeometry(0.058, 0);
  const pommel = new THREE.Mesh(pommelGeo, goldMat);
  pommel.position.y = -0.35;
  pivot.add(pommel);
  disposables.push(pommelGeo);

  // Crackling energy arc ribbon hugging blade length during charge & cleave
  const arcSegments = 16;
  const energyArcPositions = new Float32Array(arcSegments * 3);
  const energyArcGeo = new THREE.BufferGeometry();
  energyArcGeo.setAttribute('position', new THREE.BufferAttribute(energyArcPositions, 3));
  const energyArcMat = new THREE.LineBasicMaterial({
    color: new THREE.Color(1.4, 2.3, 3.2),
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
  });
  const energyArcLine = new THREE.Line(energyArcGeo, energyArcMat);
  energyArcLine.frustumCulled = false;
  pivot.add(energyArcLine);
  disposables.push(energyArcGeo, energyArcMat);

  // Dual interlocking crescent slash ribbons: molten amber-gold main + cool steel-cyan counter-slash!
  const slashMainGeo = createSlashArcGeometry(0.45, 2.55, Math.PI * 0.96);
  const slashMainMat = createSlashMaterial('#ffc15e', '#4aa3ff');
  const slashMain = new THREE.Mesh(slashMainGeo, slashMainMat);

  const slashCounterGeo = createSlashArcGeometry(0.62, 2.05, Math.PI * 0.78);
  const slashCounterMat = createSlashMaterial('#a8e0ff', '#ff9f43');
  const slashCounter = new THREE.Mesh(slashCounterGeo, slashCounterMat);

  disposables.push(slashMainGeo, slashMainMat, slashCounterGeo, slashCounterMat);

  return {
    pivot,
    edgeMat,
    runeMat,
    slashMain,
    slashMainMat,
    slashCounter,
    slashCounterMat,
    energyArcLine,
    energyArcPositions,
    energyArcMat,
    bladeLength,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
