import { CtaSection } from "@/components/landing/cta";
import { Hero } from "@/components/landing/hero";
import { HowStrip } from "@/components/landing/how-strip";
import { StatsSection } from "@/components/landing/stats";
import { TrustSection } from "@/components/landing/trust";

export default function HomePage() {
  return (
    <div className="space-y-24">
      <Hero />
      <HowStrip />
      <StatsSection />
      <TrustSection />
      <CtaSection />
    </div>
  );
}
