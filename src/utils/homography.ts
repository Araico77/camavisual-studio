import type { LayerTransform, QuadCorners, QuadPoint } from '../types/visuals';

export function getDefaultQuad(): QuadCorners {
  return [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 1, y: 1 },
    { x: 0, y: 1 },
  ];
}

export function clampQuadPoint(pt: QuadPoint, margin = 0.02): QuadPoint {
  return {
    x: Math.max(-margin, Math.min(1 + margin, pt.x)),
    y: Math.max(-margin, Math.min(1 + margin, pt.y)),
  };
}

/**
 * Computes the 4 screen-space corners (TL, TR, BR, BL) in normalized [0..1] canvas coordinates
 * (y=0 top, y=1 bottom) from a LayerTransform. If `transform.quad` is defined, returns it directly.
 */
export function getQuadFromTransform(t: LayerTransform): QuadCorners {
  if (t.quad && t.quad.length === 4) {
    return [
      { ...t.quad[0] },
      { ...t.quad[1] },
      { ...t.quad[2] },
      { ...t.quad[3] },
    ];
  }
  const cx = 0.5 + t.x * 0.5;
  const cy = 0.5 - t.y * 0.5;
  const hw = 0.5 * (t.width ?? 1) * t.layerScale;
  const hh = 0.5 * (t.height ?? 1) * t.layerScale;
  const rad = (t.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const skX = Math.tan(((t.skewX ?? 0) * Math.PI) / 180);
  const skY = Math.tan(((t.skewY ?? 0) * Math.PI) / 180);

  const localCorners: [number, number][] = [
    [-hw, -hh], // TL
    [hw, -hh],  // TR
    [hw, hh],   // BR
    [-hw, hh],  // BL
  ];

  return localCorners.map(([lx, ly]) => {
    const sx = lx + ly * skX;
    const sy = ly + lx * skY;
    const rx = sx * cos - sy * sin;
    const ry = sx * sin + sy * cos;
    return { x: cx + rx, y: cy + ry };
  }) as QuadCorners;
}

export function isIdentityQuad(quad: QuadCorners | undefined): boolean {
  if (!quad) return true;
  const eps = 0.0015;
  return (
    Math.abs(quad[0].x - 0) < eps &&
    Math.abs(quad[0].y - 0) < eps &&
    Math.abs(quad[1].x - 1) < eps &&
    Math.abs(quad[1].y - 0) < eps &&
    Math.abs(quad[2].x - 1) < eps &&
    Math.abs(quad[2].y - 1) < eps &&
    Math.abs(quad[3].x - 0) < eps &&
    Math.abs(quad[3].y - 1) < eps
  );
}

export function getQuadBounds(quad: QuadCorners) {
  const xs = quad.map((p) => p.x);
  const ys = quad.map((p) => p.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  return {
    minX,
    maxX,
    minY,
    maxY,
    width: Math.max(0.02, maxX - minX),
    height: Math.max(0.02, maxY - minY),
    cx: (minX + maxX) * 0.5,
    cy: (minY + maxY) * 0.5,
  };
}

/**
 * Solves 8x8 linear system A * x = b using Gaussian elimination with partial pivoting.
 */
function solve8x8(A: number[][], b: number[]): number[] | null {
  const n = 8;
  const M = A.map((row, i) => [...row, b[i]!]);

  for (let col = 0; col < n; col++) {
    let pivotRow = col;
    let maxVal = Math.abs(M[col]![col]!);
    for (let r = col + 1; r < n; r++) {
      const v = Math.abs(M[r]![col]!);
      if (v > maxVal) {
        maxVal = v;
        pivotRow = r;
      }
    }
    if (maxVal < 1e-10) return null;
    if (pivotRow !== col) {
      const tmp = M[col]!;
      M[col] = M[pivotRow]!;
      M[pivotRow] = tmp;
    }

    const pivot = M[col]![col]!;
    for (let j = col; j <= n; j++) {
      M[col]![j] = M[col]![j]! / pivot;
    }

    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r]![col]!;
      for (let j = col; j <= n; j++) {
        M[r]![j] = M[r]![j]! - factor * M[col]![j]!;
      }
    }
  }

  return M.map((row) => row[n]!);
}

/**
 * Solves 3x3 projective homography mapping 4 source points -> 4 destination points.
 * Returns row-major 9-element matrix [h0, h1, h2, h3, h4, h5, h6, h7, 1].
 */
export function solveHomography(
  src: [QuadPoint, QuadPoint, QuadPoint, QuadPoint],
  dst: [QuadPoint, QuadPoint, QuadPoint, QuadPoint],
): number[] | null {
  const A: number[][] = [];
  const b: number[] = [];

  for (let i = 0; i < 4; i++) {
    const sx = src[i]!.x;
    const sy = src[i]!.y;
    const dx = dst[i]!.x;
    const dy = dst[i]!.y;

    A.push([sx, sy, 1, 0, 0, 0, -dx * sx, -dx * sy]);
    b.push(dx);

    A.push([0, 0, 0, sx, sy, 1, -dy * sx, -dy * sy]);
    b.push(dy);
  }

  const h = solve8x8(A, b);
  if (!h) return null;
  return [h[0]!, h[1]!, h[2]!, h[3]!, h[4]!, h[5]!, h[6]!, h[7]!, 1];
}

/**
 * Computes column-major mat3 for WebGL `uniformMatrix3fv` mapping GL screen UV
 * (y=0 bottom, y=1 top) -> canonical texture UV (y=0 bottom, y=1 top).
 */
export function computeWebGLInverseHomography(quad: QuadCorners): Float32Array {
  // Convert top-down UI quad (y=0 top) to GL UV coordinates (y=0 bottom)
  const glDst: [QuadPoint, QuadPoint, QuadPoint, QuadPoint] = [
    { x: quad[0].x, y: 1 - quad[0].y }, // TL -> GL (0, 1)
    { x: quad[1].x, y: 1 - quad[1].y }, // TR -> GL (1, 1)
    { x: quad[2].x, y: 1 - quad[2].y }, // BR -> GL (1, 0)
    { x: quad[3].x, y: 1 - quad[3].y }, // BL -> GL (0, 0)
  ];
  const canonicalUv: [QuadPoint, QuadPoint, QuadPoint, QuadPoint] = [
    { x: 0, y: 1 }, // TL
    { x: 1, y: 1 }, // TR
    { x: 1, y: 0 }, // BR
    { x: 0, y: 0 }, // BL
  ];

  // Solve inverse mapping directly: glScreenUv -> canonicalUv
  const h = solveHomography(glDst, canonicalUv);
  if (!h) {
    return new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]);
  }
  // Convert row-major to WebGL column-major 3x3
  return new Float32Array([
    h[0]!, h[3]!, h[6]!,
    h[1]!, h[4]!, h[7]!,
    h[2]!, h[5]!, h[8]!,
  ]);
}

/**
 * Computes CSS `matrix3d(...)` mapping a DOM box of size (w, h) to arbitrary pixel quad.
 */
export function computeCssMatrix3dFromQuad(
  width: number,
  height: number,
  quad: QuadCorners,
): string {
  const src: [QuadPoint, QuadPoint, QuadPoint, QuadPoint] = [
    { x: 0, y: 0 },
    { x: width, y: 0 },
    { x: width, y: height },
    { x: 0, y: height },
  ];
  const dst: [QuadPoint, QuadPoint, QuadPoint, QuadPoint] = [
    { x: quad[0].x * width, y: quad[0].y * height },
    { x: quad[1].x * width, y: quad[1].y * height },
    { x: quad[2].x * width, y: quad[2].y * height },
    { x: quad[3].x * width, y: quad[3].y * height },
  ];
  const h = solveHomography(src, dst);
  if (!h) return 'none';
  // CSS matrix3d is column-major 4x4
  const m = [
    h[0]!, h[3]!, 0, h[6]!,
    h[1]!, h[4]!, 0, h[7]!,
    0, 0, 1, 0,
    h[2]!, h[5]!, 0, h[8]!,
  ];
  return `matrix3d(${m.map((v) => (Math.abs(v) < 1e-8 ? '0' : v.toFixed(6))).join(',')})`;
}
