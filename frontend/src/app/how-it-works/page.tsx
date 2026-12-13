import type { Metadata } from "next";
import Link from "next/link";
import { NullModelDemo } from "@/components/how/null-model-demo";
import { PlantedTable } from "@/components/how/planted-table";
import { Reveal } from "@/components/motion/reveal";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "How it works" };

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <Reveal>
      <section id={id} aria-labelledby={`${id}-h`} className="scroll-mt-24">
        <h2 id={`${id}-h`} className="font-display text-2xl font-semibold tracking-tight">{title}</h2>
        <div className="mt-3 space-y-3 leading-relaxed text-foreground/90">{children}</div>
      </section>
    </Reveal>
  );
}

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-14 px-4 py-10 sm:px-6">
      <header>
        <h1 className="font-display text-4xl font-semibold tracking-tight">How it works</h1>
        <p className="mt-3 text-lg text-muted-foreground">
          The whole method in plain language: how groups are found, how we decide a group is more than coincidence, and what the numbers on each cluster page mean.
          Everything here runs on <strong className="text-foreground">simulated patients</strong>.
        </p>
      </header>

      <Section id="problem" title="The problem">
        <p>
          Someone with a rare or hard-to-diagnose condition often sees many doctors, and each sees only their own slice of the symptoms. If several other people share the
          same unusual combination, nobody is in a position to notice. PhenoPattern asks: <em>across many patients, is there a combination of symptoms that shows up together
          more often than chance can explain?</em> A yes is a lead for further investigation, never a diagnosis.
        </p>
      </Section>

      <Section id="vocabulary" title="1. A shared vocabulary">
        <p>
          Symptoms are written with the Human Phenotype Ontology (HPO), a large catalogue where terms form a family tree: “focal-onset seizure” is a kind of “seizure”, which is a
          kind of “abnormality of the nervous system”. We add each term's ancestors to a patient's list, so patients with related but not identical descriptions still overlap.
        </p>
      </Section>

      <Section id="information" title="2. Rare symptoms carry more information">
        <p>
          Two people who both report fatigue have told us very little: about one in five people does. Two people who share a rare heart-valve anomaly have told us a lot. Every
          symptom gets a weight that grows as it gets rarer in the cohort, and two patients' similarity is the weight of what they share.
        </p>
      </Section>

      <Section id="null" title="3. What counts as “more than chance”?">
        <p>
          Unrelated symptoms still pile up in the same people by luck, and the more common they are, the more often. So “unusual” has to be measured against what chance
          predicts <em>for symptoms this common</em>. Try it:
        </p>
        <NullModelDemo />
        <p>
          The real pipeline does this at the level of whole groups. It makes copies of the data in which the symptoms are shuffled between patients, but every symptom stays exactly
          as common and every patient keeps their number of symptoms. It repeats the <em>entire</em> grouping on each copy, so the shuffled data gets the same chance to find
          impressive-looking groups. A real group is called unusual only if it scores higher than groups of the same size found in shuffled data, which gives its p-value.
        </p>
      </Section>

      <Section id="fdr" title="4. Many groups, many chances to be fooled">
        <p>
          Dozens of groups are tested at once, so some will look unusual by luck. We control the <strong>false-discovery rate</strong> (Benjamini-Hochberg): among the groups we call
          significant, we aim for no more than about 5% to be flukes. The <strong>q-value</strong> on each cluster page is its p-value adjusted for this. A cluster is
          significant when q is at most 0.05, and one just above that is shown as a <em>near miss</em>, a weak signal worth a look but not a finding.
        </p>
      </Section>

      <Section id="privacy" title="5. Privacy by design">
        <p>
          A pattern is only shown if at least five patients are behind it, and the site never serves rows for individual patients. The symptom checker compares your list with
          the clusters and then forgets it: nothing is saved, and your symptoms travel in the body of a request, not in a web address. (This is a size rule in the spirit of
          k-anonymity, not a formal privacy guarantee.)
        </p>
      </Section>

      <Section id="leads" title="6. Disease leads, and why they are not diagnoses">
        <p>
          For significant clusters, known diseases are ranked by how well their published symptom lists resemble the group's typical symptoms. The “match strength” label
          (strong, moderate or weak) says how far the top disease stands out from the typical disease. It is <em>not</em> the chance that anyone has that disease. Because the
          demo patients were simulated from the same published descriptions, the benchmark's lead accuracy is optimistic by construction.
        </p>
      </Section>

      <Section id="planted" title="7. What the method found in this demo">
        <PlantedTable />
      </Section>

      <Section id="limits" title="8. Limits, honestly">
        <p>
          The method misses many real groups, especially diseases with few described symptoms, and it can merge similar diseases into one cluster. Everything is tested only on
          simulated data, whose assumptions are mine. The benchmark page reports the false-alarm rate, the recall, and the full list of limitations.
        </p>
        <p>
          <Link href="/benchmark" className={buttonVariants({ variant: "outline" })}>See the benchmark results</Link>
        </p>
      </Section>
    </div>
  );
}
