"use client";

import { motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { EmptyState, ErrorState } from "@/components/feedback/states";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatQ } from "@/lib/format";
import { forceLayout } from "@/lib/graph-layout";
import { useGraph } from "@/lib/queries";
import type { Graph } from "@/lib/types";

const W = 900;
const H = 560;
const clusterRadius = (n: number) => Math.min(44, 16 + Math.sqrt(n) * 5);
const TERM_RADIUS = 6;

function addNeighbor(map: Map<string, Set<string>>, a: string, b: string) {
  const set = map.get(a) ?? new Set<string>();
  set.add(b);
  map.set(a, set);
}

function buildModel(g: Graph) {
  const radius = new Map(g.nodes.map((n) => [n.id, n.type === "cluster" ? clusterRadius(n.n_patients ?? 5) : TERM_RADIUS] as const));
  const pos = forceLayout(
    g.nodes.map((n) => ({ id: n.id, radius: radius.get(n.id) })),
    g.edges.map((e) => ({ source: e.source, target: e.target, weight: Math.log1p(e.weight) })),
    { width: W, height: H, seed: 7, padding: 48 },
  );
  const neighbors = new Map<string, Set<string>>();
  for (const e of g.edges) {
    addNeighbor(neighbors, e.source, e.target);
    addNeighbor(neighbors, e.target, e.source);
  }
  return { radius, pos, neighbors };
}

/**
 * The significant clusters (teal) and their typical symptoms (indigo), laid out so linked things sit together.
 * Hover or focus a cluster to highlight its symptoms; click or press Enter to open it. A text version is provided below.
 */
export function Constellation() {
  const graph = useGraph();
  const router = useRouter();
  const reduce = useReducedMotion();
  const [active, setActive] = useState<string | null>(null);
  const model = useMemo(() => (graph.data ? buildModel(graph.data) : null), [graph.data]);

  if (graph.isPending) return <Skeleton className="h-[420px] w-full" />;
  if (graph.isError) return <ErrorState title="Could not load the constellation" message={graph.error instanceof Error ? graph.error.message : undefined} onRetry={() => graph.refetch()} />;
  const g = graph.data;
  const clusterNodes = g.nodes.filter((n) => n.type === "cluster");
  if (!model || clusterNodes.length === 0) {
    return <EmptyState title="Nothing to draw yet">No cluster passed the significance threshold in this run, so there are no patterns to show as a graph.</EmptyState>;
  }

  const open = (label: string) => router.push(`/clusters/${label}`);
  const isNear = (id: string) => active === null || active === id || (model.neighbors.get(active)?.has(id) ?? false);
  const clustersOfTerm = (id: string) => model.neighbors.get(id)?.size ?? 0;

  return (
    <div className="space-y-4">
      <Card className="p-2 sm:p-4">
        <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="group" aria-label="Constellation of significant clusters and their typical symptoms">
          <g>
            {g.edges.map((e) => {
              const a = model.pos[e.source];
              const b = model.pos[e.target];
              if (!a || !b) return null;
              const lit = active === null || active === e.source || active === e.target;
              return (
                <line key={`${e.source}-${e.target}`} x1={a.x} y1={a.y} x2={b.x} y2={b.y}
                  className="stroke-muted-foreground" strokeWidth={0.8 + Math.log1p(e.weight) * 0.35} opacity={lit ? 0.45 : 0.08} />
              );
            })}
          </g>
          <g>
            {g.nodes.filter((n) => n.type === "term").map((n) => {
              const p = model.pos[n.id];
              if (!p) return null;
              const showLabel = active !== null ? model.neighbors.get(active)?.has(n.id) === true : clustersOfTerm(n.id) > 1;
              return (
                <g key={n.id} opacity={isNear(n.id) ? 1 : 0.2}>
                  <title>{n.label}</title>
                  <circle cx={p.x} cy={p.y} r={TERM_RADIUS} className="fill-secondary" />
                  {showLabel ? (
                    <text x={p.x} y={p.y - TERM_RADIUS - 6} textAnchor="middle" className="fill-foreground text-xs"
                      style={{ paintOrder: "stroke", stroke: "var(--card)", strokeWidth: 4 }}>
                      {n.label.length > 34 ? `${n.label.slice(0, 33)}…` : n.label}
                    </text>
                  ) : null}
                </g>
              );
            })}
          </g>
          <g>
            {clusterNodes.map((n) => {
              const p = model.pos[n.id];
              const r = model.radius.get(n.id) ?? 20;
              if (!p) return null;
              const label = `${n.label}, ${n.n_patients ?? "?"} patients${n.q_value != null ? `, q ${formatQ(n.q_value)}` : ""}. Open details.`;
              return (
                <motion.g
                  key={n.id}
                  initial={reduce ? false : { opacity: 0 }}
                  animate={{ opacity: isNear(n.id) ? 1 : 0.25 }}
                  transition={{ duration: 0.3 }}
                  tabIndex={0}
                  role="link"
                  aria-label={label}
                  className="cursor-pointer outline-none"
                  onClick={() => open(n.label)}
                  onKeyDown={(e: { key: string; preventDefault: () => void }) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      open(n.label);
                    }
                  }}
                  onMouseEnter={() => setActive(n.id)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(n.id)}
                  onBlur={() => setActive(null)}
                >
                  <title>{label}</title>
                  {active === n.id ? <circle cx={p.x} cy={p.y} r={r + 5} fill="none" className="stroke-ring" strokeWidth={3} /> : null}
                  <circle cx={p.x} cy={p.y} r={r} className="fill-primary" />
                  <text x={p.x} y={p.y} textAnchor="middle" dominantBaseline="central" className="fill-primary-foreground text-[11px] font-semibold">
                    {n.label}
                  </text>
                </motion.g>
              );
            })}
          </g>
        </svg>
      </Card>

      <p className="text-sm text-muted-foreground">
        <span className="font-medium text-primary">Teal circles</span> are significant clusters (bigger = more patients).{" "}
        <span className="font-medium text-secondary">Indigo dots</span> are their typical symptoms; a line means “typical of this cluster”. Symptoms shared by
        several clusters are labelled. Hover or focus a cluster to highlight its symptoms; click it to open its evidence.
      </p>

      <details className="rounded-2xl border border-border bg-card p-4 text-sm">
        <summary className="cursor-pointer font-medium">Text version of this graph</summary>
        <ul className="mt-3 space-y-2">
          {clusterNodes.map((n) => (
            <li key={n.id}>
              <Link href={`/clusters/${n.label}`} className="font-medium text-primary underline underline-offset-2">Cluster {n.label}</Link>
              <span className="text-muted-foreground"> ({n.n_patients} patients): </span>
              {[...(model.neighbors.get(n.id) ?? [])].map((id) => g.nodes.find((x) => x.id === id)?.label).filter(Boolean).join("; ")}
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
