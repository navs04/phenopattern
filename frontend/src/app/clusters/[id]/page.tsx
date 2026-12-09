import type { Metadata } from "next";
import { ClusterDetailView } from "@/components/clusters/cluster-detail-view";

type Params = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { id } = await params;
  return { title: `Cluster ${id}` };
}

export default async function ClusterPage({ params }: Params) {
  const { id } = await params;
  return <ClusterDetailView id={id} />;
}
