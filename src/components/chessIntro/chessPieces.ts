import * as THREE from 'three';

export type PieceKind = 'pawn' | 'rook' | 'knight' | 'bishop' | 'queen' | 'king';
export type PieceSide = 'white' | 'black';

export interface ChessPieceMaterials {
  whiteBody: THREE.MeshPhysicalMaterial;
  whiteAccent: THREE.MeshStandardMaterial;
  blackBody: THREE.MeshPhysicalMaterial;
  blackAccent: THREE.MeshStandardMaterial;
  feltBase: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export function createPieceMaterials(): ChessPieceMaterials {
  // Museum-grade lacquered ivory / warm pearl bone pieces with champagne-brass trim collars
  const whiteBody = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#efe8d8'),
    roughness: 0.22,
    metalness: 0.04,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
  });

  const whiteAccent = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#cfa95f'),
    roughness: 0.22,
    metalness: 0.94,
  });

  // Deep smoked obsidian / blackened walnut pieces with dark antique gold trim collars
  const blackBody = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#1c212b'),
    roughness: 0.2,
    metalness: 0.16,
    clearcoat: 0.95,
    clearcoatRoughness: 0.12,
  });

  const blackAccent = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#b68f48'),
    roughness: 0.28,
    metalness: 0.92,
  });

  // Matte green/charcoal billiard felt pad beneath every pedestal base
  const feltBase = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#18211c'),
    roughness: 0.94,
    metalness: 0.0,
  });

  return {
    whiteBody,
    whiteAccent,
    blackBody,
    blackAccent,
    feltBase,
    dispose: () => {
      whiteBody.dispose();
      whiteAccent.dispose();
      blackBody.dispose();
      blackAccent.dispose();
      feltBase.dispose();
    },
  };
}

function makeLathe(profile: Array<[number, number]>, segments = 32): THREE.LatheGeometry {
  const pts = profile.map(([r, y]) => new THREE.Vector2(Math.max(0.002, r), y));
  const geo = new THREE.LatheGeometry(pts, segments);
  geo.computeVertexNormals();
  return geo;
}

function createKnightHeadGeometry(): THREE.ExtrudeGeometry {
  // Iconic sculpted Staunton stallion silhouette in XY plane, extruded with soft bevels
  const s = new THREE.Shape();
  s.moveTo(-0.22, 0.0);
  s.lineTo(0.21, 0.0);
  // Chest / front neck rising cleanly to throat
  s.bezierCurveTo(0.24, 0.18, 0.16, 0.34, 0.08, 0.44);
  // Jawline & nostrils curving to muzzle
  s.bezierCurveTo(0.18, 0.42, 0.29, 0.36, 0.34, 0.34);
  s.quadraticCurveTo(0.38, 0.36, 0.36, 0.44);
  // Bridge of nose & forehead
  s.bezierCurveTo(0.32, 0.56, 0.24, 0.66, 0.14, 0.72);
  // Alert sculpted ears
  s.lineTo(0.12, 0.84);
  s.lineTo(0.03, 0.76);
  s.lineTo(-0.02, 0.83);
  s.lineTo(-0.07, 0.74);
  // Flowing arched mane sweeping down to neck base
  s.bezierCurveTo(-0.22, 0.68, -0.30, 0.46, -0.27, 0.24);
  s.bezierCurveTo(-0.25, 0.12, -0.24, 0.05, -0.22, 0.0);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 0.16,
    bevelEnabled: true,
    bevelThickness: 0.048,
    bevelSize: 0.036,
    bevelSegments: 4,
    curveSegments: 18,
  });
  geo.translate(0, 0, -0.08);
  geo.computeVertexNormals();
  return geo;
}

export interface SharedPieceGeometries {
  feltPad: THREE.CylinderGeometry;
  pawnBody: THREE.LatheGeometry;
  pawnCollar: THREE.TorusGeometry;
  pawnHead: THREE.SphereGeometry;
  rookBase: THREE.LatheGeometry;
  rookCollar: THREE.TorusGeometry;
  rookMerlon: THREE.BoxGeometry;
  rookCap: THREE.CylinderGeometry;
  knightBase: THREE.LatheGeometry;
  knightCollar: THREE.TorusGeometry;
  knightHead: THREE.ExtrudeGeometry;
  bishopBody: THREE.LatheGeometry;
  bishopCollar: THREE.TorusGeometry;
  bishopMitre: THREE.LatheGeometry;
  bishopFinial: THREE.SphereGeometry;
  queenBody: THREE.LatheGeometry;
  queenCollar: THREE.TorusGeometry;
  queenCrownRing: THREE.TorusGeometry;
  queenSpike: THREE.ConeGeometry;
  queenBead: THREE.SphereGeometry;
  queenFinial: THREE.SphereGeometry;
  kingBody: THREE.LatheGeometry;
  kingCollar: THREE.TorusGeometry;
  kingCrownRing: THREE.TorusGeometry;
  kingCrossV: THREE.BoxGeometry;
  kingCrossH: THREE.BoxGeometry;
  dispose: () => void;
}

export function createSharedPieceGeometries(): SharedPieceGeometries {
  const feltPad = new THREE.CylinderGeometry(0.35, 0.36, 0.025, 28);

  const pawnBody = makeLathe([
    [0.33, 0.025],
    [0.35, 0.05],
    [0.32, 0.11],
    [0.24, 0.18],
    [0.18, 0.28],
    [0.135, 0.44],
    [0.12, 0.56],
    [0.19, 0.59],
    [0.19, 0.625],
    [0.11, 0.65],
    [0.06, 0.69],
  ]);
  const pawnCollar = new THREE.TorusGeometry(0.185, 0.022, 10, 28);
  const pawnHead = new THREE.SphereGeometry(0.155, 24, 20);

  const rookBase = makeLathe([
    [0.36, 0.025],
    [0.38, 0.06],
    [0.35, 0.14],
    [0.27, 0.21],
    [0.23, 0.36],
    [0.20, 0.62],
    [0.215, 0.78],
    [0.30, 0.85],
    [0.31, 0.96],
    [0.22, 0.96],
    [0.21, 0.90],
    [0.01, 0.90],
  ]);
  const rookCollar = new THREE.TorusGeometry(0.24, 0.026, 10, 28);
  const rookMerlon = new THREE.BoxGeometry(0.14, 0.13, 0.095);
  const rookCap = new THREE.CylinderGeometry(0.23, 0.23, 0.06, 20);

  const knightBase = makeLathe([
    [0.36, 0.025],
    [0.385, 0.06],
    [0.35, 0.14],
    [0.28, 0.22],
    [0.25, 0.34],
    [0.29, 0.38],
    [0.24, 0.42],
  ]);
  const knightCollar = new THREE.TorusGeometry(0.27, 0.028, 10, 28);
  const knightHead = createKnightHeadGeometry();

  const bishopBody = makeLathe([
    [0.35, 0.025],
    [0.375, 0.06],
    [0.34, 0.14],
    [0.26, 0.22],
    [0.20, 0.36],
    [0.145, 0.66],
    [0.225, 0.71],
    [0.225, 0.75],
    [0.145, 0.79],
    [0.09, 0.84],
  ]);
  const bishopCollar = new THREE.TorusGeometry(0.22, 0.025, 10, 28);
  const bishopMitre = makeLathe([
    [0.10, 0.82],
    [0.175, 0.94],
    [0.165, 1.07],
    [0.11, 1.18],
    [0.04, 1.25],
  ]);
  const bishopFinial = new THREE.SphereGeometry(0.058, 18, 16);

  const queenBody = makeLathe([
    [0.375, 0.025],
    [0.40, 0.065],
    [0.365, 0.15],
    [0.28, 0.25],
    [0.22, 0.44],
    [0.155, 0.84],
    [0.24, 0.90],
    [0.24, 0.95],
    [0.17, 1.00],
    [0.255, 1.22],
    [0.21, 1.26],
    [0.12, 1.32],
    [0.05, 1.36],
  ]);
  const queenCollar = new THREE.TorusGeometry(0.235, 0.028, 10, 32);
  const queenCrownRing = new THREE.TorusGeometry(0.245, 0.026, 10, 32);
  const queenSpike = new THREE.ConeGeometry(0.048, 0.16, 10);
  const queenBead = new THREE.SphereGeometry(0.036, 14, 12);
  const queenFinial = new THREE.SphereGeometry(0.072, 20, 16);

  const kingBody = makeLathe([
    [0.39, 0.025],
    [0.415, 0.07],
    [0.38, 0.16],
    [0.295, 0.26],
    [0.235, 0.46],
    [0.165, 0.92],
    [0.26, 0.98],
    [0.26, 1.04],
    [0.185, 1.10],
    [0.275, 1.36],
    [0.235, 1.44],
    [0.13, 1.49],
    [0.04, 1.52],
  ]);
  const kingCollar = new THREE.TorusGeometry(0.255, 0.03, 10, 32);
  const kingCrownRing = new THREE.TorusGeometry(0.265, 0.026, 10, 32);
  const kingCrossV = new THREE.BoxGeometry(0.068, 0.30, 0.068);
  const kingCrossH = new THREE.BoxGeometry(0.21, 0.068, 0.068);

  const all: THREE.BufferGeometry[] = [
    feltPad,
    pawnBody,
    pawnCollar,
    pawnHead,
    rookBase,
    rookCollar,
    rookMerlon,
    rookCap,
    knightBase,
    knightCollar,
    knightHead,
    bishopBody,
    bishopCollar,
    bishopMitre,
    bishopFinial,
    queenBody,
    queenCollar,
    queenCrownRing,
    queenSpike,
    queenBead,
    queenFinial,
    kingBody,
    kingCollar,
    kingCrownRing,
    kingCrossV,
    kingCrossH,
  ];

  return {
    feltPad,
    pawnBody,
    pawnCollar,
    pawnHead,
    rookBase,
    rookCollar,
    rookMerlon,
    rookCap,
    knightBase,
    knightCollar,
    knightHead,
    bishopBody,
    bishopCollar,
    bishopMitre,
    bishopFinial,
    queenBody,
    queenCollar,
    queenCrownRing,
    queenSpike,
    queenBead,
    queenFinial,
    kingBody,
    kingCollar,
    kingCrownRing,
    kingCrossV,
    kingCrossH,
    dispose: () => {
      all.forEach((g) => g.dispose());
    },
  };
}

export function buildChessPieceGroup(
  kind: PieceKind,
  side: PieceSide,
  geos: SharedPieceGeometries,
  mats: ChessPieceMaterials
): THREE.Group {
  const group = new THREE.Group();
  const bodyMat = side === 'white' ? mats.whiteBody : mats.blackBody;
  const accentMat = side === 'white' ? mats.whiteAccent : mats.blackAccent;

  const addMesh = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    y = 0,
    x = 0,
    z = 0,
    castShadow = true
  ) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };

  // Weighted base felt pad flush at y = 0
  addMesh(geos.feltPad, mats.feltBase, 0.0125, 0, 0, false);

  if (kind === 'pawn') {
    addMesh(geos.pawnBody, bodyMat);
    const collar = addMesh(geos.pawnCollar, accentMat, 0.605);
    collar.rotation.x = Math.PI / 2;
    addMesh(geos.pawnHead, bodyMat, 0.80);
    group.scale.setScalar(0.92);
  } else if (kind === 'rook') {
    addMesh(geos.rookBase, bodyMat);
    const collar = addMesh(geos.rookCollar, accentMat, 0.805);
    collar.rotation.x = Math.PI / 2;
    addMesh(geos.rookCap, accentMat, 0.90);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const m = addMesh(geos.rookMerlon, bodyMat, 1.02, Math.cos(a) * 0.255, Math.sin(a) * 0.255);
      m.rotation.y = -a + Math.PI / 2;
    }
    group.scale.setScalar(0.95);
  } else if (kind === 'knight') {
    addMesh(geos.knightBase, bodyMat);
    const collar = addMesh(geos.knightCollar, accentMat, 0.385);
    collar.rotation.x = Math.PI / 2;
    const head = addMesh(geos.knightHead, bodyMat, 0.37);
    // Orient stallion facing forward toward opponent (+X in shape becomes -Z for white, +Z for black)
    head.rotation.y = side === 'white' ? Math.PI / 2 : -Math.PI / 2;
    group.scale.setScalar(0.95);
  } else if (kind === 'bishop') {
    addMesh(geos.bishopBody, bodyMat);
    const collar = addMesh(geos.bishopCollar, accentMat, 0.73);
    collar.rotation.x = Math.PI / 2;
    addMesh(geos.bishopMitre, bodyMat);
    addMesh(geos.bishopFinial, accentMat, 1.29);
    group.scale.setScalar(0.97);
  } else if (kind === 'queen') {
    addMesh(geos.queenBody, bodyMat);
    const collar = addMesh(geos.queenCollar, accentMat, 0.925);
    collar.rotation.x = Math.PI / 2;
    const ring = addMesh(geos.queenCrownRing, accentMat, 1.22);
    ring.rotation.x = Math.PI / 2;
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const rx = Math.cos(a) * 0.24;
      const rz = Math.sin(a) * 0.24;
      const sp = addMesh(geos.queenSpike, accentMat, 1.30, rx, rz);
      sp.rotation.z = -Math.cos(a) * 0.16;
      sp.rotation.x = Math.sin(a) * 0.16;
      addMesh(geos.queenBead, accentMat, 1.39, Math.cos(a) * 0.255, Math.sin(a) * 0.255);
    }
    addMesh(geos.queenFinial, accentMat, 1.425);
  } else if (kind === 'king') {
    addMesh(geos.kingBody, bodyMat);
    const collar = addMesh(geos.kingCollar, accentMat, 1.01);
    collar.rotation.x = Math.PI / 2;
    const ring = addMesh(geos.kingCrownRing, accentMat, 1.36);
    ring.rotation.x = Math.PI / 2;
    addMesh(geos.kingCrossV, accentMat, 1.63);
    addMesh(geos.kingCrossH, accentMat, 1.68);
  }

  return group;
}
