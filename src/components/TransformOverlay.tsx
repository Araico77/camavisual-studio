import { useRef, useState } from 'react';
import type { Layer, LayerTransform, QuadCorners, QuadPoint } from '../types/visuals';
import {
  clampQuadPoint,
  getQuadBounds,
  getQuadFromTransform,
} from '../utils/homography';

interface TransformOverlayProps {
  layers: Layer[];
  selectedLayer: Layer | null;
  showGrid: boolean;
  snapEnabled: boolean;
  spacePanning: boolean;
  onUpdateTransform: (layerId: string, nextTransform: LayerTransform) => void;
}

type DragKind =
  | { type: 'corner'; index: 0 | 1 | 2 | 3 }
  | { type: 'edge'; index: 0 | 1 | 2 | 3 } // 0=top, 1=right, 2=bottom, 3=left
  | { type: 'move' }
  | { type: 'rotate' };

interface DragState {
  kind: DragKind;
  startClientX: number;
  startClientY: number;
  startQuad: QuadCorners;
  startTransform: LayerTransform;
  rect: DOMRect;
}

const SNAP_THRESHOLD = 0.018;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function bilinearQuad(q: QuadCorners, u: number, v: number): QuadPoint {
  const topX = lerp(q[0].x, q[1].x, u);
  const topY = lerp(q[0].y, q[1].y, u);
  const botX = lerp(q[3].x, q[2].x, u);
  const botY = lerp(q[3].y, q[2].y, u);
  return { x: lerp(topX, botX, v), y: lerp(topY, botY, v) };
}

export function TransformOverlay({
  layers,
  selectedLayer,
  showGrid,
  snapEnabled,
  spacePanning,
  onUpdateTransform,
}: TransformOverlayProps) {
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const [snapGuides, setSnapGuides] = useState<{ x: number | null; y: number | null }>({
    x: null,
    y: null,
  });

  const quad = selectedLayer ? getQuadFromTransform(selectedLayer.transform) : null;
  const bounds = quad ? getQuadBounds(quad) : null;

  const startDrag = (ev: React.PointerEvent, kind: DragKind) => {
    if (!selectedLayer || selectedLayer.locked || !quad) return;
    const container = overlayRef.current;
    if (!container) return;
    ev.preventDefault();
    ev.stopPropagation();
    (ev.currentTarget as Element).setPointerCapture?.(ev.pointerId);
    dragRef.current = {
      kind,
      startClientX: ev.clientX,
      startClientY: ev.clientY,
      startQuad: [
        { ...quad[0] },
        { ...quad[1] },
        { ...quad[2] },
        { ...quad[3] },
      ],
      startTransform: { ...selectedLayer.transform },
      rect: container.getBoundingClientRect(),
    };
  };

  const handlePointerMove = (ev: React.PointerEvent) => {
    const drag = dragRef.current;
    if (!drag || !selectedLayer || selectedLayer.locked) return;
    const { rect, startQuad, startTransform, kind } = drag;
    if (rect.width <= 0 || rect.height <= 0) return;

    const dx = (ev.clientX - drag.startClientX) / rect.width;
    const dy = (ev.clientY - drag.startClientY) / rect.height;
    const lockAspect = ev.shiftKey || Boolean(startTransform.lockAspect);
    const fromCenter = ev.altKey;

    const sb = getQuadBounds(startQuad);
    let nextQuad: QuadCorners = [
      { ...startQuad[0] },
      { ...startQuad[1] },
      { ...startQuad[2] },
      { ...startQuad[3] },
    ];
    let nextRotation = startTransform.rotation;
    let gx: number | null = null;
    let gy: number | null = null;

    if (kind.type === 'move') {
      let mdx = dx;
      let mdy = dy;

      if (snapEnabled) {
        const snapTargetsX = [0, 0.5, 1];
        const snapTargetsY = [0, 0.5, 1];
        if (showGrid) {
          for (let g = 1; g < 8; g++) {
            snapTargetsX.push(g / 8);
            snapTargetsY.push(g / 8);
          }
        }
        for (const other of layers) {
          if (other.id === selectedLayer.id || !other.visible) continue;
          const ob = getQuadBounds(getQuadFromTransform(other.transform));
          snapTargetsX.push(ob.minX, ob.cx, ob.maxX);
          snapTargetsY.push(ob.minY, ob.cy, ob.maxY);
        }

        const candX = [sb.minX + mdx, sb.cx + mdx, sb.maxX + mdx];
        for (const tx of snapTargetsX) {
          for (const cxVal of candX) {
            if (Math.abs(cxVal - tx) < SNAP_THRESHOLD) {
              mdx += tx - cxVal;
              gx = tx;
              break;
            }
          }
          if (gx !== null) break;
        }

        const candY = [sb.minY + mdy, sb.cy + mdy, sb.maxY + mdy];
        for (const ty of snapTargetsY) {
          for (const cyVal of candY) {
            if (Math.abs(cyVal - ty) < SNAP_THRESHOLD) {
              mdy += ty - cyVal;
              gy = ty;
              break;
            }
          }
          if (gy !== null) break;
        }
      }

      nextQuad = startQuad.map((p) =>
        clampQuadPoint({ x: p.x + mdx, y: p.y + mdy }, 0.35),
      ) as QuadCorners;
    } else if (kind.type === 'corner') {
      const idx = kind.index;
      if (lockAspect || fromCenter) {
        // Uniform / center-anchored scaling while keeping quad shape
        const anchorIdx = ((idx + 2) % 4) as 0 | 1 | 2 | 3;
        const anchor = fromCenter ? { x: sb.cx, y: sb.cy } : startQuad[anchorIdx];
        const origCorner = startQuad[idx];
        const vx = origCorner.x - anchor.x;
        const vy = origCorner.y - anchor.y;
        const nx = vx + dx;
        const ny = vy + dy;
        let sx = Math.abs(vx) > 0.01 ? nx / vx : 1;
        let sy = Math.abs(vy) > 0.01 ? ny / vy : 1;
        if (lockAspect) {
          const uniform = Math.abs(dx) > Math.abs(dy) ? sx : sy;
          sx = uniform;
          sy = uniform;
        }
        sx = Math.max(0.08, Math.min(3.5, sx));
        sy = Math.max(0.08, Math.min(3.5, sy));
        nextQuad = startQuad.map((p) =>
          clampQuadPoint({
            x: anchor.x + (p.x - anchor.x) * sx,
            y: anchor.y + (p.y - anchor.y) * sy,
          }),
        ) as QuadCorners;
      } else {
        // Free quadrilateral / perspective corner deformation
        nextQuad[idx] = clampQuadPoint({
          x: startQuad[idx].x + dx,
          y: startQuad[idx].y + dy,
        });
      }
    } else if (kind.type === 'edge') {
      // Edge midpoint drag: stretch or slant that edge freely
      const edgePairs: [0 | 1 | 2 | 3, 0 | 1 | 2 | 3][] = [
        [0, 1], // Top
        [1, 2], // Right
        [2, 3], // Bottom
        [3, 0], // Left
      ];
      const [a, b] = edgePairs[kind.index]!;
      const oppPairs: [0 | 1 | 2 | 3, 0 | 1 | 2 | 3][] = [
        [3, 2],
        [0, 3],
        [1, 0],
        [2, 1],
      ];
      const [oa, ob] = oppPairs[kind.index]!;

      nextQuad[a] = clampQuadPoint({ x: startQuad[a].x + dx, y: startQuad[a].y + dy });
      nextQuad[b] = clampQuadPoint({ x: startQuad[b].x + dx, y: startQuad[b].y + dy });
      if (fromCenter) {
        nextQuad[oa] = clampQuadPoint({ x: startQuad[oa].x - dx, y: startQuad[oa].y - dy });
        nextQuad[ob] = clampQuadPoint({ x: startQuad[ob].x - dx, y: startQuad[ob].y - dy });
      }
    } else if (kind.type === 'rotate') {
      const mx = (ev.clientX - rect.left) / rect.width;
      const my = (ev.clientY - rect.top) / rect.height;
      const startAngle = Math.atan2(
        (startQuad[0].y + startQuad[1].y) * 0.5 - sb.cy,
        (startQuad[0].x + startQuad[1].x) * 0.5 - sb.cx,
      );
      const currAngle = Math.atan2(my - sb.cy, mx - sb.cx);
      let deltaRad = currAngle - startAngle;
      if (ev.shiftKey) {
        const snapRad = Math.PI / 12; // 15-degree snapping
        deltaRad = Math.round(deltaRad / snapRad) * snapRad;
      }
      const cos = Math.cos(deltaRad);
      const sin = Math.sin(deltaRad);
      nextQuad = startQuad.map((p) => {
        const rx = p.x - sb.cx;
        const ry = p.y - sb.cy;
        return clampQuadPoint({
          x: sb.cx + rx * cos - ry * sin,
          y: sb.cy + rx * sin + ry * cos,
        });
      }) as QuadCorners;
      const deg = ((startTransform.rotation + (deltaRad * 180) / Math.PI + 540) % 360) - 180;
      nextRotation = Math.round(deg);
    }

    setSnapGuides({ x: gx, y: gy });

    const nb = getQuadBounds(nextQuad);
    onUpdateTransform(selectedLayer.id, {
      ...startTransform,
      x: Number(((nb.cx - 0.5) * 2).toFixed(3)),
      y: Number(((0.5 - nb.cy) * 2).toFixed(3)),
      width: Number(nb.width.toFixed(3)),
      height: Number(nb.height.toFixed(3)),
      rotation: nextRotation,
      quad: nextQuad,
    });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
    setSnapGuides({ x: null, y: null });
  };

  const midpoints: QuadPoint[] = quad
    ? [
        { x: (quad[0].x + quad[1].x) * 0.5, y: (quad[0].y + quad[1].y) * 0.5 }, // top
        { x: (quad[1].x + quad[2].x) * 0.5, y: (quad[1].y + quad[2].y) * 0.5 }, // right
        { x: (quad[2].x + quad[3].x) * 0.5, y: (quad[2].y + quad[3].y) * 0.5 }, // bottom
        { x: (quad[3].x + quad[0].x) * 0.5, y: (quad[3].y + quad[0].y) * 0.5 }, // left
      ]
    : [];

  // Rotation handle placed cleanly outward along top edge normal (clamped into visible view)
  let rotHandle: QuadPoint | null = null;
  if (quad && midpoints[0] && bounds) {
    const nx = midpoints[0].x - bounds.cx;
    const ny = midpoints[0].y - bounds.cy;
    const len = Math.hypot(nx, ny) || 1;
    rotHandle = {
      x: Math.max(0.03, Math.min(0.97, midpoints[0].x + (nx / len) * 0.08)),
      y: Math.max(0.04, Math.min(0.96, midpoints[0].y + (ny / len) * 0.08)),
    };
  }

  return (
    <div
      ref={overlayRef}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerDown={(ev) => {
        if (spacePanning && selectedLayer && !selectedLayer.locked) {
          startDrag(ev, { type: 'move' });
        }
      }}
      className={`absolute inset-0 z-10 select-none touch-none ${
        spacePanning ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none'
      }`}
    >
      {/* Background Architectural Grid + Snap Guides + Mesh Perimeter SVG */}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        {showGrid && (
          <g stroke="rgba(255,42,26,0.18)" strokeWidth="0.2">
            {[12.5, 25, 37.5, 50, 62.5, 75, 87.5].map((pos) => (
              <g key={pos}>
                <line x1={pos} y1={0} x2={pos} y2={100} strokeDasharray={pos === 50 ? undefined : '1,1'} />
                <line x1={0} y1={pos} x2={100} y2={pos} strokeDasharray={pos === 50 ? undefined : '1,1'} />
              </g>
            ))}
          </g>
        )}

        {/* Active Snapping Guide Lines */}
        {snapGuides.x !== null && (
          <line
            x1={snapGuides.x * 100}
            y1={0}
            x2={snapGuides.x * 100}
            y2={100}
            stroke="#50C878"
            strokeWidth="0.35"
            strokeDasharray="1.5,1"
          />
        )}
        {snapGuides.y !== null && (
          <line
            x1={0}
            y1={snapGuides.y * 100}
            x2={100}
            y2={snapGuides.y * 100}
            stroke="#50C878"
            strokeWidth="0.35"
            strokeDasharray="1.5,1"
          />
        )}

        {/* Selected Element Control Mesh Perimeter + Optional Subdivisions */}
        {selectedLayer && quad && (
          <g>
            <polygon
              points={quad.map((p) => `${p.x * 100},${p.y * 100}`).join(' ')}
              fill="rgba(255, 42, 26, 0.03)"
              stroke={selectedLayer.locked ? '#FFB020' : '#FF2A1A'}
              strokeWidth="0.45"
              strokeDasharray={selectedLayer.locked ? '2,1.5' : undefined}
            />

            {selectedLayer.transform.showMeshGrid &&
              [0.333, 0.666].map((t) => {
                const h0 = bilinearQuad(quad, 0, t);
                const h1 = bilinearQuad(quad, 1, t);
                const v0 = bilinearQuad(quad, t, 0);
                const v1 = bilinearQuad(quad, t, 1);
                return (
                  <g key={t} stroke="rgba(255,42,26,0.45)" strokeWidth="0.25" strokeDasharray="1,1">
                    <line x1={h0.x * 100} y1={h0.y * 100} x2={h1.x * 100} y2={h1.y * 100} />
                    <line x1={v0.x * 100} y1={v0.y * 100} x2={v1.x * 100} y2={v1.y * 100} />
                  </g>
                );
              })}

            {!selectedLayer.locked && rotHandle && midpoints[0] && (
              <line
                x1={midpoints[0].x * 100}
                y1={midpoints[0].y * 100}
                x2={rotHandle.x * 100}
                y2={rotHandle.y * 100}
                stroke="#FF2A1A"
                strokeWidth="0.35"
              />
            )}
          </g>
        )}
      </svg>

      {/* Interactive Handles (only when element is selected and unlocked) */}
      {selectedLayer && !selectedLayer.locked && quad && bounds && (
        <>
          {/* Center Move Handle */}
          <button
            type="button"
            aria-label={`Mover ${selectedLayer.name}`}
            title="Arrastra para mover · Shift/Alt en esquinas para escalar"
            onPointerDown={(ev) => startDrag(ev, { type: 'move' })}
            style={{
              left: `${Math.max(4, Math.min(96, bounds.cx * 100))}%`,
              top: `${Math.max(6, Math.min(94, bounds.cy * 100))}%`,
            }}
            className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex h-5 w-5 cursor-move items-center justify-center rounded-full border border-[#FF2A1A] bg-[#070707]/90 shadow-md hover:scale-110"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF2A1A]" />
          </button>

          {/* 4 Corner Handles (Free Quad / Perspective / Scale) */}
          {quad.map((pt, idx) => (
            <button
              key={`corner-${idx}`}
              type="button"
              aria-label={`Esquina ${idx + 1} de ${selectedLayer.name}`}
              title="Arrastra esquina para deformar libremente · Shift = proporción · Alt = centro"
              onPointerDown={(ev) => startDrag(ev, { type: 'corner', index: idx as 0 | 1 | 2 | 3 })}
              style={{
                left: `${Math.max(2, Math.min(98, pt.x * 100))}%`,
                top: `${Math.max(3, Math.min(97, pt.y * 100))}%`,
              }}
              className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 h-3.5 w-3.5 cursor-nwse-resize rounded-[2px] border border-white bg-[#FF2A1A] shadow-md hover:scale-125"
            />
          ))}

          {/* 4 Edge Midpoint Handles (Stretch / Slant) */}
          {midpoints.map((pt, idx) => (
            <button
              key={`edge-${idx}`}
              type="button"
              aria-label={`Borde ${idx + 1} de ${selectedLayer.name}`}
              title="Arrastra punto medio para estirar o inclinar lateral"
              onPointerDown={(ev) => startDrag(ev, { type: 'edge', index: idx as 0 | 1 | 2 | 3 })}
              style={{
                left: `${Math.max(2, Math.min(98, pt.x * 100))}%`,
                top: `${Math.max(3, Math.min(97, pt.y * 100))}%`,
              }}
              className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 h-2.5 w-2.5 cursor-grab rounded-full border border-[#FF2A1A] bg-[#F4F1EC] shadow-md hover:scale-125"
            />
          ))}

          {/* Rotation Handle */}
          {rotHandle && (
            <button
              type="button"
              aria-label={`Rotar ${selectedLayer.name}`}
              title="Arrastra para rotar (Shift = pasos de 15°)"
              onPointerDown={(ev) => startDrag(ev, { type: 'rotate' })}
              style={{
                left: `${rotHandle.x * 100}%`,
                top: `${rotHandle.y * 100}%`,
              }}
              className="pointer-events-auto absolute -translate-x-1/2 -translate-y-1/2 flex h-4 w-4 cursor-crosshair items-center justify-center rounded-full border border-[#F4F1EC] bg-[#A80D12] text-[8px] font-bold text-white shadow-md hover:scale-125"
            >
              ↻
            </button>
          )}
        </>
      )}
    </div>
  );
}
