import type { Metadata } from "next";
import { BenchmarkView } from "@/components/benchmark/benchmark-view";

export const metadata: Metadata = { title: "Benchmark results" };

export default function BenchmarkPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <header className="mb-8 max-w-3xl">
        <h1 className="font-display text-4xl font-semibold tracking-tight">Benchmark results</h1>
        <p className="mt-3 text-muted-foreground">
          How well does the method work, and where does it fail? Every number below comes from simulated patients with planted groups, so we know the right answers. This is
          evidence about the method on simulated data, not about real patients.
        </p>
      </header>
      <BenchmarkView />
    </div>
  );
}
