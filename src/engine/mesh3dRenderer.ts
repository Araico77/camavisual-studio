import type { Object3DConfig, Object3DShape } from '../types/visuals';

interface Vec3 {
  x: number;
  y: number;
  z: number;
}

interface MeshData {
  vertices: Vec3[];
  triangles: [number, number, number][];
}

export function createDefaultObject3DConfig(overrides?: Partial<Object3DConfig>): Object3DConfig {
  return {
    shape: 'icosahedron',
    viewMode: 'solidEdges',
    meshColor: '#FF2A1A',
    faceColor: '#1C090C',
    edgeThickness: 2,
    meshOpacity: 0.95,
    faceOpacity: 0.72,
    showFaces: true,
    showVertices: false,
    edgeAngleThreshold: 15,
    subdivisions: 2,
    rotSpeedX: 0.35,
    rotSpeedY: 0.65,
    rotSpeedZ: 0.12,
    ...overrides,
  };
}

function normalize(v: Vec3): Vec3 {
  const len = Math.hypot(v.x, v.y, v.z) || 1;
  return { x: v.x / len, y: v.y / len, z: v.z / len };
}

function sub(a: Vec3, b: Vec3): Vec3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function cross(a: Vec3, b: Vec3): Vec3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function dot(a: Vec3, b: Vec3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}

function buildCube(subdiv: number): MeshData {
  const n = Math.max(1, Math.min(5, Math.round(subdiv)));
  const vertices: Vec3[] = [];
  const triangles: [number, number, number][] = [];

  const faces: { origin: Vec3; u: Vec3; v: Vec3 }[] = [
    { origin: { x: -1, y: -1, z: 1 }, u: { x: 2, y: 0, z: 0 }, v: { x: 0, y: 2, z: 0 } },
    { origin: { x: 1, y: -1, z: -1 }, u: { x: -2, y: 0, z: 0 }, v: { x: 0, y: 2, z: 0 } },
    { origin: { x: 1, y: -1, z: 1 }, u: { x: 0, y: 0, z: -2 }, v: { x: 0, y: 2, z: 0 } },
    { origin: { x: -1, y: -1, z: -1 }, u: { x: 0, y: 0, z: 2 }, v: { x: 0, y: 2, z: 0 } },
    { origin: { x: -1, y: 1, z: 1 }, u: { x: 2, y: 0, z: 0 }, v: { x: 0, y: 0, z: -2 } },
    { origin: { x: -1, y: -1, z: -1 }, u: { x: 2, y: 0, z: 0 }, v: { x: 0, y: 0, z: 2 } },
  ];

  // Deduplicate shared edge vertices so dihedral angle checks work cleanly
  const vertMap = new Map<string, number>();
  const addVert = (p: Vec3): number => {
    const key = `${Math.round(p.x * 1000)},${Math.round(p.y * 1000)},${Math.round(p.z * 1000)}`;
    const existing = vertMap.get(key);
    if (existing !== undefined) return existing;
    const idx = vertices.length;
    vertices.push(p);
    vertMap.set(key, idx);
    return idx;
  };

  for (const f of faces) {
    const grid: number[][] = [];
    for (let j = 0; j <= n; j++) {
      const row: number[] = [];
      const tv = j / n;
      for (let i = 0; i <= n; i++) {
        const tu = i / n;
        row.push(
          addVert({
            x: (f.origin.x + f.u.x * tu + f.v.x * tv) * 0.72,
            y: (f.origin.y + f.u.y * tu + f.v.y * tv) * 0.72,
            z: (f.origin.z + f.u.z * tu + f.v.z * tv) * 0.72,
          }),
        );
      }
      grid.push(row);
    }
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const a = grid[j]![i]!;
        const b = grid[j]![i + 1]!;
        const c = grid[j + 1]![i + 1]!;
        const d = grid[j + 1]![i]!;
        triangles.push([a, b, c], [a, c, d]);
      }
    }
  }
  return { vertices, triangles };
}

function buildSphere(subdiv: number): MeshData {
  const rings = 5 + subdiv * 3;
  const segs = 8 + subdiv * 4;
  const vertices: Vec3[] = [];
  const triangles: [number, number, number][] = [];

  for (let y = 0; y <= rings; y++) {
    const phi = (y / rings) * Math.PI;
    const sy = Math.cos(phi);
    const r = Math.sin(phi);
    for (let x = 0; x < segs; x++) {
      const theta = (x / segs) * Math.PI * 2;
      vertices.push({ x: r * Math.cos(theta), y: sy, z: r * Math.sin(theta) });
    }
  }

  for (let y = 0; y < rings; y++) {
    for (let x = 0; x < segs; x++) {
      const xNext = (x + 1) % segs;
      const a = y * segs + x;
      const b = y * segs + xNext;
      const c = (y + 1) * segs + xNext;
      const d = (y + 1) * segs + x;
      if (y > 0) triangles.push([a, b, d]);
      if (y < rings - 1) triangles.push([b, c, d]);
    }
  }
  return { vertices, triangles };
}

function buildTorus(subdiv: number): MeshData {
  const majorSegs = 10 + subdiv * 5;
  const minorSegs = 6 + subdiv * 3;
  const R = 0.72;
  const r = 0.28;
  const vertices: Vec3[] = [];
  const triangles: [number, number, number][] = [];

  for (let i = 0; i < majorSegs; i++) {
    const u = (i / majorSegs) * Math.PI * 2;
    const cu = Math.cos(u);
    const su = Math.sin(u);
    for (let j = 0; j < minorSegs; j++) {
      const v = (j / minorSegs) * Math.PI * 2;
      const cv = Math.cos(v);
      const sv = Math.sin(v);
      vertices.push({
        x: (R + r * cv) * cu,
        y: r * sv,
        z: (R + r * cv) * su,
      });
    }
  }

  for (let i = 0; i < majorSegs; i++) {
    const iNext = (i + 1) % majorSegs;
    for (let j = 0; j < minorSegs; j++) {
      const jNext = (j + 1) % minorSegs;
      const a = i * minorSegs + j;
      const b = iNext * minorSegs + j;
      const c = iNext * minorSegs + jNext;
      const d = i * minorSegs + jNext;
      triangles.push([a, b, c], [a, c, d]);
    }
  }
  return { vertices, triangles };
}

function buildOctahedron(): MeshData {
  const vertices: Vec3[] = [
    { x: 0, y: 1, z: 0 },
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 0, z: 1 },
    { x: -1, y: 0, z: 0 },
    { x: 0, y: 0, z: -1 },
    { x: 0, y: -1, z: 0 },
  ];
  const triangles: [number, number, number][] = [
    [0, 2, 1], [0, 3, 2], [0, 4, 3], [0, 1, 4],
    [5, 1, 2], [5, 2, 3], [5, 3, 4], [5, 4, 1],
  ];
  return { vertices, triangles };
}

function buildIcosahedron(subdiv: number): MeshData {
  const t = (1 + Math.sqrt(5)) / 2;
  const raw: Vec3[] = [
    { x: -1, y: t, z: 0 }, { x: 1, y: t, z: 0 }, { x: -1, y: -t, z: 0 }, { x: 1, y: -t, z: 0 },
    { x: 0, y: -1, z: t }, { x: 0, y: 1, z: t }, { x: 0, y: -1, z: -t }, { x: 0, y: 1, z: -t },
    { x: t, y: 0, z: -1 }, { x: t, y: 0, z: 1 }, { x: -t, y: 0, z: -1 }, { x: -t, y: 0, z: 1 },
  ].map(normalize);

  let tris: [number, number, number][] = [
    [0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11],
    [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8],
    [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9],
    [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1],
  ];

  const steps = Math.max(0, Math.min(2, subdiv - 1));
  for (let s = 0; s < steps; s++) {
    const midCache = new Map<string, number>();
    const midPoint = (a: number, b: number) => {
      const key = a < b ? `${a}_${b}` : `${b}_${a}`;
      const cached = midCache.get(key);
      if (cached !== undefined) return cached;
      const va = raw[a]!;
      const vb = raw[b]!;
      const idx = raw.length;
      raw.push(normalize({ x: (va.x + vb.x) * 0.5, y: (va.y + vb.y) * 0.5, z: (va.z + vb.z) * 0.5 }));
      midCache.set(key, idx);
      return idx;
    };
    const nextTris: [number, number, number][] = [];
    for (const [a, b, c] of tris) {
      const ab = midPoint(a, b);
      const bc = midPoint(b, c);
      const ca = midPoint(c, a);
      nextTris.push([a, ab, ca], [b, bc, ab], [c, ca, bc], [ab, bc, ca]);
    }
    tris = nextTris;
  }
  return { vertices: raw, triangles: tris };
}

function buildPyramid(): MeshData {
  const vertices: Vec3[] = [
    { x: 0, y: 0.92, z: 0 },
    { x: -0.82, y: -0.68, z: 0.82 },
    { x: 0.82, y: -0.68, z: 0.82 },
    { x: 0.82, y: -0.68, z: -0.82 },
    { x: -0.82, y: -0.68, z: -0.82 },
  ];
  const triangles: [number, number, number][] = [
    [0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 1],
    [1, 4, 3], [1, 3, 2],
  ];
  return { vertices, triangles };
}

function buildCylinder(subdiv: number): MeshData {
  const segs = 6 + subdiv * 4;
  const r = 0.65;
  const h = 0.82;
  const vertices: Vec3[] = [{ x: 0, y: h, z: 0 }, { x: 0, y: -h, z: 0 }];
  const triangles: [number, number, number][] = [];

  for (let i = 0; i < segs; i++) {
    const a = (i / segs) * Math.PI * 2;
    vertices.push({ x: Math.cos(a) * r, y: h, z: Math.sin(a) * r });
    vertices.push({ x: Math.cos(a) * r, y: -h, z: Math.sin(a) * r });
  }

  for (let i = 0; i < segs; i++) {
    const next = (i + 1) % segs;
    const t0 = 2 + i * 2;
    const b0 = 3 + i * 2;
    const t1 = 2 + next * 2;
    const b1 = 3 + next * 2;
    triangles.push([0, t1, t0], [1, b0, b1], [t0, t1, b1], [t0, b1, b0]);
  }
  return { vertices, triangles };
}

const meshCache = new Map<string, MeshData>();

function getMesh(shape: Object3DShape, subdivisions: number): MeshData {
  const key = `${shape}_${subdivisions}`;
  const cached = meshCache.get(key);
  if (cached) return cached;
  let mesh: MeshData;
  switch (shape) {
    case 'cube':
      mesh = buildCube(subdivisions);
      break;
    case 'sphere':
      mesh = buildSphere(subdivisions);
      break;
    case 'torus':
      mesh = buildTorus(subdivisions);
      break;
    case 'octahedron':
      mesh = buildOctahedron();
      break;
    case 'pyramid':
      mesh = buildPyramid();
      break;
    case 'cylinder':
      mesh = buildCylinder(subdivisions);
      break;
    case 'icosahedron':
    default:
      mesh = buildIcosahedron(subdivisions);
      break;
  }
  meshCache.set(key, mesh);
  return mesh;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return [255, 42, 26];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

/**
 * Renders 3D geometry with real Solid, Solid+Edges, Full Wireframe (WireframeGeometry),
 * Hard Edges only (EdgesGeometry dihedral angle threshold), Translucent+Wireframe, and X-Ray modes.
 */
export function renderObject3DToCanvas(
  canvas: HTMLCanvasElement,
  cfg: Object3DConfig,
  timeSec: number,
  audioBeat = 0,
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const mesh = getMesh(cfg.shape, Math.max(1, Math.min(5, Math.round(cfg.subdivisions))));
  const ax = timeSec * cfg.rotSpeedX + 0.35;
  const ay = timeSec * cfg.rotSpeedY + 0.5;
  const az = timeSec * cfg.rotSpeedZ;

  const cx = Math.cos(ax), sx = Math.sin(ax);
  const cy = Math.cos(ay), sy = Math.sin(ay);
  const cz = Math.cos(az), sz = Math.sin(az);

  const scale = Math.min(w, h) * 0.36 * (1 + audioBeat * 0.06);
  const camZ = 3.2;

  // Transform & project all vertices
  const worldVerts: Vec3[] = new Array(mesh.vertices.length);
  const projVerts: { x: number; y: number; z: number }[] = new Array(mesh.vertices.length);

  for (let i = 0; i < mesh.vertices.length; i++) {
    const v = mesh.vertices[i]!;
    // Rotate X
    const y1 = v.y * cx - v.z * sx;
    const z1 = v.y * sx + v.z * cx;
    // Rotate Y
    const x2 = v.x * cy + z1 * sy;
    const z2 = -v.x * sy + z1 * cy;
    // Rotate Z
    const x3 = x2 * cz - y1 * sz;
    const y3 = x2 * sz + y1 * cz;

    worldVerts[i] = { x: x3, y: y3, z: z2 };
    const persp = camZ / Math.max(0.5, camZ - z2);
    projVerts[i] = {
      x: w * 0.5 + x3 * scale * persp,
      y: h * 0.5 - y3 * scale * persp,
      z: z2,
    };
  }

  // Compute face normals & build edge adjacency map for dihedral angle filtering (EdgesGeometry)
  const faceNormals: Vec3[] = new Array(mesh.triangles.length);
  const edgeMap = new Map<string, { a: number; b: number; faces: number[] }>();

  for (let fi = 0; fi < mesh.triangles.length; fi++) {
    const [ia, ib, ic] = mesh.triangles[fi]!;
    const va = worldVerts[ia]!;
    const vb = worldVerts[ib]!;
    const vc = worldVerts[ic]!;
    faceNormals[fi] = normalize(cross(sub(vb, va), sub(vc, va)));

    const pairs: [number, number][] = [
      [ia, ib],
      [ib, ic],
      [ic, ia],
    ];
    for (const [p0, p1] of pairs) {
      const a = Math.min(p0, p1);
      const b = Math.max(p0, p1);
      const key = `${a}_${b}`;
      const existing = edgeMap.get(key);
      if (existing) existing.faces.push(fi);
      else edgeMap.set(key, { a, b, faces: [fi] });
    }
  }

  const mode = cfg.viewMode;
  const drawFaces =
    cfg.showFaces &&
    (mode === 'solid' || mode === 'solidEdges' || mode === 'translucentWire' || mode === 'xray');
  const drawWire =
    mode === 'solidEdges' ||
    mode === 'wireframe' ||
    mode === 'hardEdges' ||
    mode === 'translucentWire' ||
    mode === 'xray';
  const onlyHardEdges = mode === 'hardEdges' || mode === 'solidEdges';

  // Sort faces back-to-front (painter's algorithm)
  const lightDir = normalize({ x: 0.45, y: 0.65, z: 0.85 });
  const [fr, fg, fb] = hexToRgb(cfg.faceColor || '#1C090C');

  if (drawFaces) {
    const sorted = mesh.triangles.map((tri, fi) => {
      const zAvg = (worldVerts[tri[0]]!.z + worldVerts[tri[1]]!.z + worldVerts[tri[2]]!.z) / 3;
      return { tri, fi, zAvg };
    });
    sorted.sort((a, b) => a.zAvg - b.zAvg);

    const baseFaceAlpha =
      mode === 'translucentWire'
        ? cfg.faceOpacity * 0.42
        : mode === 'xray'
          ? cfg.faceOpacity * 0.22
          : cfg.faceOpacity;

    for (const { tri, fi } of sorted) {
      const n = faceNormals[fi]!;
      const facing = n.z;
      if (mode === 'solid' || mode === 'solidEdges') {
        if (facing < -0.15) continue; // backface cull for opaque solid modes
      }
      const p0 = projVerts[tri[0]]!;
      const p1 = projVerts[tri[1]]!;
      const p2 = projVerts[tri[2]]!;

      const shade = 0.35 + Math.max(0, Math.abs(dot(n, lightDir))) * 0.65;
      const rim = mode === 'xray' ? Math.pow(1 - Math.abs(facing), 1.8) * 140 : 0;

      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.closePath();

      ctx.fillStyle = `rgba(${Math.min(255, Math.round(fr * shade + rim))},${Math.min(255, Math.round(fg * shade + rim * 0.2))},${Math.min(255, Math.round(fb * shade + rim * 0.15))},${Math.max(0, Math.min(1, baseFaceAlpha)).toFixed(3)})`;
      ctx.fill();
    }
  }

  // Draw edges (WireframeGeometry / EdgesGeometry hard-edge threshold / X-Ray)
  if (drawWire) {
    const thresholdCos = Math.cos((Math.max(1, Math.min(89, cfg.edgeAngleThreshold)) * Math.PI) / 180);
    const [mr, mg, mb] = hexToRgb(cfg.meshColor || '#FF2A1A');
    const lineWidth = Math.max(0.5, cfg.edgeThickness * (Math.min(w, h) / 600));

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = lineWidth;

    for (const edge of edgeMap.values()) {
      if (onlyHardEdges && edge.faces.length === 2) {
        const n1 = faceNormals[edge.faces[0]!]!;
        const n2 = faceNormals[edge.faces[1]!]!;
        // If dihedral angle between adjacent faces is smaller than threshold, skip coplanar/smooth edge
        if (dot(n1, n2) > thresholdCos) continue;
      }

      const pA = projVerts[edge.a]!;
      const pB = projVerts[edge.b]!;
      const avgZ = (pA.z + pB.z) * 0.5;
      const depthFade = mode === 'xray' ? (avgZ < 0 ? 0.28 : 0.95) : 0.45 + Math.max(0, (avgZ + 1) * 0.35);

      if (mode === 'xray' && avgZ < 0) {
        ctx.setLineDash([4, 4]);
      } else {
        ctx.setLineDash([]);
      }

      ctx.strokeStyle = `rgba(${mr},${mg},${mb},${Math.max(0, Math.min(1, cfg.meshOpacity * depthFade)).toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(pA.x, pA.y);
      ctx.lineTo(pB.x, pB.y);
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }

  // Optional vertices overlay
  if (cfg.showVertices) {
    const [mr, mg, mb] = hexToRgb(cfg.meshColor || '#FF2A1A');
    const ptRadius = Math.max(1.8, cfg.edgeThickness * 1.15 * (Math.min(w, h) / 600));
    ctx.fillStyle = `rgba(${Math.min(255, mr + 45)},${Math.min(255, mg + 45)},${Math.min(255, mb + 45)},${Math.max(0, Math.min(1, cfg.meshOpacity)).toFixed(3)})`;
    for (const p of projVerts) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, ptRadius, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}
