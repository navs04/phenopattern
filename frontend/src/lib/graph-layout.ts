/**
 * Small deterministic force-directed layout (Fruchterman-Reingold) for the constellation view.
 *
 *   all nodes repel each other   (force k^2 / d)
 *   linked nodes attract         (force d^2 / k, scaled by edge weight)
 *   a weak pull to the centre keeps disconnected pieces on screen
 *   a cooling "temperature" limits how far a node may move each step, so the layout settles
 *
 * Deterministic: the same input and seed always give the same picture (seeded PRNG, no Math.random).
 * Written by hand (instead of a graph library) so it is easy to explain and to test.
 */
export interface LayoutNode {
  id: string;
  radius?: number;
}
export interface LayoutEdge {
  source: string;
  target: string;
  weight?: number;
}
export interface LayoutOptions {
  width: number;
  height: number;
  iterations?: number;
  seed?: number;
  padding?: number;
}
export interface Point {
  x: number;
  y: number;
}

/** mulberry32: a tiny seeded PRNG. */
export function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function forceLayout(nodes: LayoutNode[], edges: LayoutEdge[], opts: LayoutOptions): Record<string, Point> {
  const { width, height, iterations = 300, seed = 1, padding = 32 } = opts;
  const n = nodes.length;
  const out: Record<string, Point> = {};
  if (n === 0) return out;
  const index = new Map<string, number>();
  nodes.forEach((nd, i) => {
    if (index.has(nd.id)) throw new Error(`duplicate node id: ${nd.id}`);
    index.set(nd.id, i);
  });
  if (n === 1) {
    out[nodes[0]!.id] = { x: width / 2, y: height / 2 };
    return out;
  }

  const rand = mulberry32(seed);
  const px = nodes.map(() => (rand() - 0.5) * width * 0.6);
  const py = nodes.map(() => (rand() - 0.5) * height * 0.6);

  const links: { a: number; b: number; w: number }[] = [];
  for (const e of edges) {
    const a = index.get(e.source);
    const b = index.get(e.target);
    if (a !== undefined && b !== undefined && a !== b) links.push({ a, b, w: e.weight ?? 1 });
  }
  const maxW = Math.max(1e-9, ...links.map((l) => l.w));
  const k = Math.sqrt((width * height) / n) * 0.9;
  let temp = Math.min(width, height) / 6;
  const cool = temp / (iterations + 1);

  for (let it = 0; it < iterations; it++) {
    const dx = new Array<number>(n).fill(0);
    const dy = new Array<number>(n).fill(0);
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const ex = px[i]! - px[j]!;
        const ey = py[i]! - py[j]!;
        const d = Math.max(Math.hypot(ex, ey), 0.01);
        const f = (k * k) / d;
        const fx = (ex / d) * f;
        const fy = (ey / d) * f;
        dx[i]! += fx; dy[i]! += fy;
        dx[j]! -= fx; dy[j]! -= fy;
      }
    }
    for (const { a, b, w } of links) {
      const ex = px[a]! - px[b]!;
      const ey = py[a]! - py[b]!;
      const d = Math.max(Math.hypot(ex, ey), 0.01);
      const f = ((d * d) / k) * Math.max(0.35, w / maxW);
      const fx = (ex / d) * f;
      const fy = (ey / d) * f;
      dx[a]! -= fx; dy[a]! -= fy;
      dx[b]! += fx; dy[b]! += fy;
    }
    for (let i = 0; i < n; i++) {
      dx[i]! -= px[i]! * 0.15; // gravity
      dy[i]! -= py[i]! * 0.15;
      const d = Math.max(Math.hypot(dx[i]!, dy[i]!), 0.01);
      const step = Math.min(d, temp);
      px[i]! += (dx[i]! / d) * step;
      py[i]! += (dy[i]! / d) * step;
    }
    temp -= cool;
  }

  // fit uniformly into the padded box, centred
  const minX = Math.min(...px), maxX = Math.max(...px), minY = Math.min(...py), maxY = Math.max(...py);
  const spanX = maxX - minX, spanY = maxY - minY;
  const availW = Math.max(width - 2 * padding, 1), availH = Math.max(height - 2 * padding, 1);
  const scale = Math.min(spanX > 1e-9 ? availW / spanX : Infinity, spanY > 1e-9 ? availH / spanY : Infinity);
  const s = Number.isFinite(scale) ? scale : 1;
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  const pts = nodes.map((_, i) => ({ x: width / 2 + (px[i]! - cx) * s, y: height / 2 + (py[i]! - cy) * s }));

  // push overlapping circles apart (a few relaxation passes), keeping them inside the box
  for (let pass = 0; pass < 40; pass++) {
    let moved = false;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const need = (nodes[i]!.radius ?? 0) + (nodes[j]!.radius ?? 0) + 2;
        const ex = pts[j]!.x - pts[i]!.x, ey = pts[j]!.y - pts[i]!.y;
        const d = Math.hypot(ex, ey);
        if (d < need) {
          const ux = d > 1e-9 ? ex / d : 1, uy = d > 1e-9 ? ey / d : 0;
          const push = (need - d) / 2;
          pts[i]!.x -= ux * push; pts[i]!.y -= uy * push;
          pts[j]!.x += ux * push; pts[j]!.y += uy * push;
          moved = true;
        }
      }
    }
    for (let i = 0; i < n; i++) {
      const r = nodes[i]!.radius ?? 0;
      pts[i]!.x = Math.min(Math.max(pts[i]!.x, r + 2), width - r - 2);
      pts[i]!.y = Math.min(Math.max(pts[i]!.y, r + 2), height - r - 2);
    }
    if (!moved) break;
  }
  nodes.forEach((nd, i) => {
    out[nd.id] = pts[i]!;
  });
  return out;
}
