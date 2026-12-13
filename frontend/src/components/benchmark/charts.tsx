"use client";

import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { chartColors } from "@/design/tokens";
import { formatRate, METHOD_LABELS, type BenchmarkView, type MethodRates, type Rate } from "@/lib/benchmark";
import { ChartFrame } from "./chart-frame";

type Method = keyof typeof METHOD_LABELS;
const METHODS: Method[] = ["pipeline", "plain", "itemsets"];
const COLORS: Record<Method, string> = { pipeline: chartColors.primary, plain: chartColors.secondary, itemsets: chartColors.warning };

const pctTick = (v: number) => `${Math.round(v * 100)}%`;
const pctTip = (v: unknown) => (typeof v === "number" ? `${Math.round(v * 100)}%` : String(v));
const tick = { fill: "var(--muted-foreground)", fontSize: 12 };
const tipStyle = { background: "var(--card)", border: "1px solid var(--border)", borderRadius: 12, color: "var(--foreground)" };
const grid = <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" vertical={false} />;

type Item = { label: string; rates: MethodRates };
const series = (items: Item[]) =>
  items.map((i) => ({ label: i.label, pipeline: i.rates.pipeline?.rate ?? null, plain: i.rates.plain?.rate ?? null, itemsets: i.rates.itemsets?.rate ?? null }));
const methodTable = (items: Item[], first: string) => ({
  head: [first, ...METHODS.map((m) => METHOD_LABELS[m])],
  rows: items.map((i) => [i.label, formatRate(i.rates.pipeline), formatRate(i.rates.plain), formatRate(i.rates.itemsets)]),
});

export function RecoveryByNoiseChart({ items }: { items: BenchmarkView["recoveryByNoise"] }) {
  const rows: Item[] = items.map((i) => ({ label: String(i.x), rates: i.rates }));
  return (
    <ChartFrame
      title="Recovery falls as noise rises"
      description="Share of planted groups recovered at each noise level (0 = clean, 1 = very noisy), averaged over group sizes and cohort sizes."
      table={methodTable(rows, "Noise level")}
    >
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={series(rows)} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
          {grid}
          <XAxis dataKey="label" tick={tick} stroke="var(--border)" label={{ value: "noise level", position: "insideBottom", offset: -4, fill: "var(--muted-foreground)", fontSize: 12 }} />
          <YAxis domain={[0, 1]} tickFormatter={pctTick} tick={tick} stroke="var(--border)" width={44} />
          <Tooltip formatter={pctTip} contentStyle={tipStyle} />
          <Legend />
          {METHODS.map((m) => <Line key={m} type="monotone" dataKey={m} name={METHOD_LABELS[m]} stroke={COLORS[m]} strokeWidth={2} dot connectNulls />)}
        </LineChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

function GroupedBars({ rows, yLabel }: { rows: Item[]; yLabel?: string }) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={series(rows)} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
        {grid}
        <XAxis dataKey="label" tick={tick} stroke="var(--border)" interval={0} />
        <YAxis domain={[0, 1]} tickFormatter={pctTick} tick={tick} stroke="var(--border)" width={44} label={yLabel ? { value: yLabel, angle: -90, position: "insideLeft", fill: "var(--muted-foreground)", fontSize: 12 } : undefined} />
        <Tooltip formatter={pctTip} contentStyle={tipStyle} cursor={{ fill: "var(--muted)" }} />
        <Legend />
        {METHODS.map((m) => <Bar key={m} dataKey={m} name={METHOD_LABELS[m]} fill={COLORS[m]} radius={[6, 6, 0, 0]} />)}
      </BarChart>
    </ResponsiveContainer>
  );
}

export function RecoveryByProfileChart({ items }: { items: BenchmarkView["byProfile"] }) {
  return (
    <ChartFrame
      title="Recovery depends on how many terms describe the disease"
      description="Diseases with few annotated terms are rarely recovered; diseases with many terms are found much more often."
      table={methodTable(items, "Annotated terms")}
    >
      <GroupedBars rows={items} />
    </ChartFrame>
  );
}

export function NullChart({ nulls }: { nulls: BenchmarkView["nulls"] }) {
  const rows: Item[] = nulls.map((n) => ({ label: `${n.kind} (${n.n} datasets)`, rates: n.rates }));
  return (
    <ChartFrame
      title="False alarms on data with no real pattern"
      description="Share of datasets where a method flagged at least one pattern even though none exists. The full pipeline's target is 5%."
      table={methodTable(rows, "Null datasets")}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={series(rows)} margin={{ top: 16, right: 16, bottom: 8, left: 0 }}>
          {grid}
          <XAxis dataKey="label" tick={tick} stroke="var(--border)" interval={0} />
          <YAxis domain={[0, 1]} tickFormatter={pctTick} tick={tick} stroke="var(--border)" width={44} />
          <Tooltip formatter={pctTip} contentStyle={tipStyle} cursor={{ fill: "var(--muted)" }} />
          <Legend />
          <ReferenceLine y={0.05} stroke="var(--muted-foreground)" strokeDasharray="5 4" label={{ value: "target 5%", position: "insideTopRight", fill: "var(--muted-foreground)", fontSize: 12 }} />
          {METHODS.map((m) => <Bar key={m} dataKey={m} name={METHOD_LABELS[m]} fill={COLORS[m]} radius={[6, 6, 0, 0]} />)}
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}

const pretty = (s: string) => s.replace(/-/g, " ").replace(/^./, (c) => c.toUpperCase());

export function HardCasesChart({ hard }: { hard: BenchmarkView["hard"] }) {
  const rows: Item[] = hard.map((h) => ({ label: pretty(h.scenario), rates: h.rates }));
  return (
    <ChartFrame
      title="Hard cases: share of planted groups recovered"
      description="Tiny groups, heavy noise, overlapping diseases, a flood of common-symptom patients, and diseases without stated frequencies. Read together with the false-discovery column in the table below."
      table={methodTable(rows, "Scenario")}
      height={340}
    >
      <GroupedBars rows={rows} />
    </ChartFrame>
  );
}

export function CalibrationChart({ calibration }: { calibration: BenchmarkView["calibration"] }) {
  const data = calibration.map((c) => ({ label: `${c.band} (n=${c.n})`, top1: c.top1?.rate ?? null }));
  const rate = (r: Rate | null) => formatRate(r);
  return (
    <ChartFrame
      title="Do match-strength bands track accuracy?"
      description="Share of recovered groups whose true disease was the top-ranked lead, by the band shown to users. Higher bands should be more accurate (in this simulation, where the check is circular)."
      table={{ head: ["Band", "Top-1 accuracy", "Top-5 accuracy"], rows: calibration.map((c) => [`${c.band} (n=${c.n})`, rate(c.top1), rate(c.top5)]) }}
    >
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 16, bottom: 8, left: 0 }}>
          {grid}
          <XAxis dataKey="label" tick={tick} stroke="var(--border)" />
          <YAxis domain={[0, 1]} tickFormatter={pctTick} tick={tick} stroke="var(--border)" width={44} />
          <Tooltip formatter={pctTip} contentStyle={tipStyle} cursor={{ fill: "var(--muted)" }} />
          <Bar dataKey="top1" name="Top-1 accuracy" fill={chartColors.primary} radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </ChartFrame>
  );
}
