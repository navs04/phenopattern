/** TanStack Query hooks: one place that knows query keys and how each endpoint is fetched. */
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { api } from "./api";
import type { ClusterQuery, MatchRequest } from "./types";

export function useHealth() {
  return useQuery({ queryKey: ["health"], queryFn: ({ signal }) => api.health(signal), staleTime: 60_000 });
}

export function useSummary() {
  return useQuery({ queryKey: ["summary"], queryFn: ({ signal }) => api.summary(signal) });
}

export function useClusters(query: ClusterQuery) {
  return useQuery({
    queryKey: ["clusters", query],
    queryFn: ({ signal }) => api.clusters(query, signal),
    placeholderData: keepPreviousData, // keep showing the old list while a new filter loads
  });
}

export function useCluster(id: string) {
  return useQuery({ queryKey: ["cluster", id], queryFn: ({ signal }) => api.cluster(id, signal) });
}

export function useGraph() {
  return useQuery({ queryKey: ["graph"], queryFn: ({ signal }) => api.graph(signal) });
}

export function useBenchmark() {
  return useQuery({ queryKey: ["benchmark"], queryFn: ({ signal }) => api.benchmark(signal) });
}

export function useTermSearch(q: string) {
  const term = q.trim();
  return useQuery({
    queryKey: ["terms", term],
    queryFn: ({ signal }) => api.searchTerms(term, 10, signal),
    enabled: term.length >= 2,
    staleTime: 10 * 60_000,
    placeholderData: keepPreviousData,
  });
}

/** POST /match. A mutation (not a query) so symptom lists are never cached or put in a URL. */
export function useMatch() {
  return useMutation({ mutationFn: (body: MatchRequest) => api.match(body) });
}
