/** Types mirroring the backend's Pydantic models (backend/app/schemas.py). Keep them in sync. */

export type Confidence = "low" | "medium" | "high";

export interface TermRef {
  id: string;
  name: string;
}

export interface ConsensusTerm {
  id: string;
  name: string;
  count: number;
  prevalence_in_cluster: number;
  prevalence_background: number;
  lift: number;
  most_specific: boolean;
  descriptive_enrichment_p: number;
}

export interface ClusterStats {
  score: number;
  p_value: number;
  q_value: number;
  p_value_floor: number;
  effect_size_z: number | null;
  lift: number | null;
  null_mean: number | null;
  null_sd: number | null;
  null_comparable_n: number;
  low_null_support: boolean;
}

export interface Lead {
  disease_id: string;
  name: string;
  score: number;
  z: number;
  confidence: Confidence;
  caveat: string;
}

export interface SimilarCluster {
  id: string;
  similarity: number;
}

export interface ClusterDetail {
  id: string;
  n_patients: number;
  significant: boolean;
  consensus_terms: ConsensusTerm[];
  stats: ClusterStats;
  leads: Lead[];
  similar_clusters: SimilarCluster[];
  plain_explanation: string;
  disclaimer: string;
}

export interface ClusterListItem {
  id: string;
  n_patients: number;
  significant: boolean;
  q_value: number;
  p_value: number;
  effect_size_z: number | null;
  lift: number | null;
  top_terms: string[];
  top_lead: string | null;
  top_lead_confidence: Confidence | null;
}

export interface ClusterList {
  total: number;
  limit: number;
  offset: number;
  items: ClusterListItem[];
}

export interface ClusterQuery {
  min_size?: number;
  max_q?: number;
  significant_only?: boolean;
  q?: string;
  limit?: number;
  offset?: number;
}

export interface TermHit {
  id: string;
  name: string;
  matched_synonym: string | null;
}

export interface MatchRequest {
  hpo_terms: string[];
  significant_only?: boolean;
  top?: number;
}

export interface SharedTerm {
  user_term: TermRef;
  matched_via: TermRef;
  ic: number;
}

export interface ClusterOnlyTerm {
  id: string;
  name: string;
  prevalence_in_cluster: number;
}

export interface MatchResult {
  cluster_id: string;
  n_patients: number;
  significant: boolean;
  q_value: number;
  similarity: number;
  shared: SharedTerm[];
  yours_only: TermRef[];
  cluster_only: ClusterOnlyTerm[];
  summary: string;
}

export interface MatchResponse {
  query_terms: TermRef[];
  results: MatchResult[];
  message: string | null;
  stored: false;
  disclaimer: string;
}

export type PlantedOutcome = "recovered" | "found_not_significant" | "not_found";

export interface PlantedStatus {
  disease_id: string;
  disease_name: string;
  size: number;
  recovered: boolean;
  best_jaccard: number;
  matched_cluster: string | null;
  status?: PlantedOutcome;
  found_as_cluster?: string | null;
  found_jaccard?: number | null;
  found_q_value?: number | null;
}

export interface Summary {
  disclaimer: string;
  simulated: boolean;
  hpo_version: string;
  n_patients: number;
  n_clusters_tested: number;
  n_significant: number;
  n_clusters_exported: number;
  runtime_s?: number;
  seed?: number | null;
  planted: PlantedStatus[];
  config?: Record<string, unknown>;
  null?: Record<string, unknown>;
}

export interface GraphNode {
  id: string;
  type: "cluster" | "term";
  label: string;
  n_patients?: number;
  q_value?: number;
}

export interface GraphEdge {
  source: string;
  target: string;
  weight: number;
}

export interface Graph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export interface Health {
  status: string;
  version: string;
  uptime_s: number;
  data: Record<string, unknown>;
}

export interface BenchmarkResponse {
  available: boolean;
  summary: Record<string, unknown> | null;
  plots: string[];
  disclaimer: string;
}
