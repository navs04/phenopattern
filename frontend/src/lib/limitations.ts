/**
 * Limitations shown on the Benchmark page. Mirrors LIMITATIONS in benchmarks/report.py (keep the two in sync).
 * Written in plain language; tests/limitations.test.ts guards the key admissions so they cannot be dropped by accident.
 */
export const LIMITATIONS: { title: string; body: string }[] = [
  { title: "Simulated data only", body: "Every patient is synthetic. Nothing here says how the method would perform on real patients, and no clinical validity is claimed." },
  { title: "The simulator is my model of the world", body: "Common-symptom prevalences, the default annotation frequency, independence of common symptoms and the noise model are assumptions. The sensitivity check varies only the prevalences." },
  { title: "The null model ignores correlations between common symptoms", body: "It keeps each symptom's frequency and each patient's symptom count, but the simulator draws common symptoms independently, so this benchmark cannot show what real comorbidities would do. They could be flagged." },
  { title: "Detectability depends on the disease", body: "Diseases described by few annotated terms are rarely recovered, and groups whose members each show a different slice of a disease are hard to find. Averages hide this: see the profile-size chart." },
  { title: "Similar diseases can merge", body: "Two similar diseases planted together were often reported as one cluster." },
  { title: "Disease-lead accuracy is optimistic by construction (circular)", body: "Patients are simulated from the same HPO annotations the leads are ranked against, so top-k accuracy measures agreement with the annotation source, not diagnostic performance on real people." },
  { title: "Recall and false discoveries must be read together", body: "The methods flag very different numbers of patterns, so recall alone is not comparable. The simple itemset baseline reaches high recall precisely because it flags so many patterns." },
  { title: "Wide uncertainty", body: "False-discovery estimates have wide confidence intervals at these sample sizes, and groups within one dataset are not independent. Treat intervals as indicative." },
  { title: "Baselines are deliberately simple", body: "Itemsets: pairs only, top 3,000 patterns by support. A stronger baseline might do better." },
  { title: "Match-strength bands are heuristic", body: "They track accuracy in this simulation but are not validated on real patients." },
];
