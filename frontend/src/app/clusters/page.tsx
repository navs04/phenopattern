import type { Metadata } from "next";
import { Explorer } from "@/components/clusters/explorer";

export const metadata: Metadata = { title: "Cluster explorer" };

export default function ClustersPage() {
  return <Explorer />;
}
