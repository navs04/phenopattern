import type { Metadata } from "next";
import { TryView } from "@/components/match/try-view";

export const metadata: Metadata = { title: "Try your own symptoms" };

export default function TryPage() {
  return <TryView />;
}
