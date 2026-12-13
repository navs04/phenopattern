"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Card, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export interface ChartTable {
  head: string[];
  rows: (string | number)[][];
}

/**
 * Wraps a Recharts chart with a title, a description, and the same numbers as an HTML table (the accessible alternative).
 * The chart itself renders only after mount: Recharts measures its container, which does not exist during server rendering.
 */
export function ChartFrame({ title, description, table, height = 300, children }: {
  title: string; description: string; table: ChartTable; height?: number; children: ReactNode;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  return (
    <Card>
      <CardTitle className="text-lg">{title}</CardTitle>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      <div className="mt-4" role="img" aria-label={`${title}. ${description} The same numbers are in the table below the chart.`} style={{ height }}>
        {mounted ? children : <Skeleton className="h-full w-full" />}
      </div>
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer font-medium">View the numbers as a table</summary>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full min-w-[28rem] text-left text-xs">
            <caption className="sr-only">{title}</caption>
            <thead className="text-muted-foreground">
              <tr>{table.head.map((h) => <th key={h} scope="col" className="py-1.5 pr-3 font-medium">{h}</th>)}</tr>
            </thead>
            <tbody>
              {table.rows.map((r, i) => (
                <tr key={i} className="border-t border-border">
                  {r.map((c, j) => (j === 0 ? <th key={j} scope="row" className="py-1.5 pr-3 font-medium">{c}</th> : <td key={j} className="py-1.5 pr-3 tabular-nums">{c}</td>))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </Card>
  );
}
