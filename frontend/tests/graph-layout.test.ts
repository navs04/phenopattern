import test from "node:test";
import assert from "node:assert/strict";
import { forceLayout, mulberry32, type LayoutEdge, type LayoutNode } from "../src/lib/graph-layout.ts";

const W = 800, H = 520;
function sample() {
  const nodes: LayoutNode[] = [];
  const edges: LayoutEdge[] = [];
  for (let c = 0; c < 3; c++) {
    nodes.push({ id: `c${c}`, radius: 22 });
    for (let t = 0; t < 6; t++) {
      nodes.push({ id: `c${c}t${t}`, radius: 6 });
      edges.push({ source: `c${c}`, target: `c${c}t${t}`, weight: 1 + t });
    }
  }
  edges.push({ source: "c0", target: "c1t0", weight: 1 }); // one shared term links clusters 0 and 1
  return { nodes, edges };
}
const dist = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.hypot(a.x - b.x, a.y - b.y);

test("seeded PRNG is deterministic and in [0, 1)", () => {
  const a = mulberry32(7), b = mulberry32(7);
  const xs = Array.from({ length: 20 }, () => a());
  assert.deepEqual(xs, Array.from({ length: 20 }, () => b()));
  assert.ok(xs.every((x) => x >= 0 && x < 1));
});

test("same input and seed give the identical layout; another seed gives another picture", () => {
  const { nodes, edges } = sample();
  const a = forceLayout(nodes, edges, { width: W, height: H, seed: 3 });
  assert.deepEqual(a, forceLayout(nodes, edges, { width: W, height: H, seed: 3 }));
  assert.notDeepEqual(a, forceLayout(nodes, edges, { width: W, height: H, seed: 4 }));
});

test("every node gets a finite position inside the box", () => {
  const { nodes, edges } = sample();
  const p = forceLayout(nodes, edges, { width: W, height: H });
  assert.equal(Object.keys(p).length, nodes.length);
  for (const nd of nodes) {
    const { x, y } = p[nd.id]!;
    assert.ok(Number.isFinite(x) && Number.isFinite(y));
    assert.ok(x >= 0 && x <= W && y >= 0 && y <= H, `${nd.id} at ${x},${y}`);
  }
});

test("linked nodes end up closer than unlinked ones, on average", () => {
  const { nodes, edges } = sample();
  const p = forceLayout(nodes, edges, { width: W, height: H });
  const linked = new Set(edges.map((e) => [e.source, e.target].sort().join("|")));
  let l = 0, ln = 0, u = 0, un = 0;
  for (let i = 0; i < nodes.length; i++)
    for (let j = i + 1; j < nodes.length; j++) {
      const d = dist(p[nodes[i]!.id]!, p[nodes[j]!.id]!);
      if (linked.has([nodes[i]!.id, nodes[j]!.id].sort().join("|"))) { l += d; ln++; } else { u += d; un++; }
    }
  assert.ok(l / ln < 0.6 * (u / un), `linked ${l / ln}, unlinked ${u / un}`);
});

test("circles do not overlap when there is room", () => {
  const { nodes, edges } = sample();
  const p = forceLayout(nodes, edges, { width: W, height: H });
  for (let i = 0; i < nodes.length; i++)
    for (let j = i + 1; j < nodes.length; j++) {
      const min = (nodes[i]!.radius ?? 0) + (nodes[j]!.radius ?? 0);
      assert.ok(dist(p[nodes[i]!.id]!, p[nodes[j]!.id]!) >= min - 0.5, `${nodes[i]!.id} overlaps ${nodes[j]!.id}`);
    }
});

test("edge cases: empty, single node, no edges, unknown edge ends, duplicate ids", () => {
  assert.deepEqual(forceLayout([], [], { width: W, height: H }), {});
  assert.deepEqual(forceLayout([{ id: "a" }], [], { width: W, height: H }), { a: { x: W / 2, y: H / 2 } });
  const p = forceLayout([{ id: "a" }, { id: "b" }, { id: "c" }], [], { width: W, height: H });
  assert.equal(Object.keys(p).length, 3);
  const q = forceLayout([{ id: "a" }, { id: "b" }], [{ source: "a", target: "zzz" }, { source: "a", target: "a" }], { width: W, height: H });
  assert.ok(Number.isFinite(q.a!.x) && Number.isFinite(q.b!.y));
  assert.throws(() => forceLayout([{ id: "a" }, { id: "a" }], [], { width: W, height: H }), /duplicate node id/);
});

test("a tiny canvas still produces finite positions", () => {
  const { nodes, edges } = sample();
  const p = forceLayout(nodes, edges, { width: 120, height: 80, padding: 40 });
  assert.ok(Object.values(p).every((q) => Number.isFinite(q.x) && Number.isFinite(q.y)));
});
