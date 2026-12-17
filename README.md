# PhenoPattern

**A research prototype for finding unusual phenotype patterns in synthetic cohorts.**

> PhenoPattern has been validated only on simulated data. It is not a diagnostic tool, does not provide medical advice, and has not been tested on real patient data.

## Overview

Patients with different conditions can share symptoms. PhenoPattern explores whether groups with similar Human Phenotype Ontology (HPO) terms form patterns that are more unusual than chance alone. It clusters synthetic patients, tests candidate clusters against a randomization-based null model, and displays significant clusters with descriptive terms and possible disease leads from published HPO annotations.

The project is designed to make the statistical process and its failure modes visible. The API serves precomputed aggregate results; it does not run detection online or store submitted symptom lists.

## Problem statement

Common symptoms can make unrelated patients look alike, while testing many candidate groups can produce chance findings. PhenoPattern studies how to discover unusual combinations and test them against a chance model—using synthetic cohorts so the methods can be explored without patient data.

## Architecture

```mermaid
flowchart LR
    HPO[HPO ontology and annotations] --> SIM[Offline synthetic cohort simulator]
    SIM --> DET[Detection and null-model testing]
    DET --> JSON[Precomputed aggregate JSON]
    JSON --> API[Read-only FastAPI]
    API --> WEB[Next.js frontend]
    USER[Visitor-entered HPO terms] -->|POST /match| API
```

The Python package in `ml/` prepares HPO profiles, simulates cohorts, and detects patterns. The generated data in `backend/data/` is served by the FastAPI backend. The Next.js app in `frontend/` displays clusters, evidence, benchmark results, and an interactive match against precomputed clusters.

## How the statistics work

1. **Represent symptoms:** HPO terms are propagated to their ontology ancestors. Rare terms in the simulated cohort receive more information weight than common terms.
2. **Find candidates:** patients are compared with an information-weighted Jaccard similarity (simGIC), then HDBSCAN groups similar patients. This step proposes candidate patterns; it does not determine significance.
3. **Score each group:** the score is the average information content of terms shared by patient pairs. It is not normalized, so sharing only a common term does not look as strong as sharing several rare terms.
4. **Build a chance baseline:** symptom assignments are swap-randomized while preserving each patient's number of terms and each term's cohort frequency. The pipeline reruns discovery on these randomized cohorts, accounting for the fact that clustering selects groups that already look similar.
5. **Test and adjust:** observed clusters are compared with null clusters of similar size to obtain empirical p-values. Benjamini–Hochberg adjusts for testing many clusters; clusters with q ≤ 0.05 are marked significant. Clusters smaller than five are not tested or displayed.

“Significant” here means unusual under this specific simulated null model. It does not mean clinically meaningful.

## Benchmark results

The full benchmark (2026-10-29; HPO release `2026-09-01`) used **510 datasets with synthetic patients**, with 100 null permutations per run and no run errors. All results are simulation results, not estimates of clinical performance.

| Measure | PhenoPattern pipeline | Plain clustering | Simple itemset baseline |
| --- | ---: | ---: | ---: |
| Group recovery across planted datasets | 47% | 62% | 89% |
| Mean false-discovery proportion in planted datasets | 0.01 | 0.93 | 0.66 |
| Null datasets with any pattern flagged: simulated null | 4% [2–10%] | 100% [96–100%] | 100% [96–100%] |
| Null datasets with any pattern flagged: swap null | 6% [2–16%] | 100% [93–100%] | 100% [93–100%] |

See the [full benchmark report](benchmarks/reports/benchmark.md) for definitions, intervals, hard cases, and additional plots.

## Run locally

Requirements: Python 3.12, Node.js 22, and npm.

```sh
# Terminal 1: API
cd backend
python -m venv .venv
. .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

```sh
# Terminal 2: frontend
cd frontend
cp .env.example .env.local
npm ci
npm run dev
```

Open `http://localhost:3000`. The local API URL in `frontend/.env.example` is `http://localhost:8000`. For Docker Compose setup and deployment, see [DEPLOYMENT.md](DEPLOYMENT.md).

Run the tests and synthetic smoke benchmark:

```sh
cd ml && pip install -e "[dev,bench]" && python -m pytest -q
cd .. && make benchmark-smoke
cd backend && pip install -r requirements-dev.txt && python -m pytest -q
cd ../frontend && npm run typecheck && npm test
```

## Limitations

- The simulator makes assumptions about symptom prevalence, missing terms, and independence. It cannot represent all real comorbidities or patient-level variation.
- The swap null preserves symptom counts and term frequencies but breaks symptom dependencies. Real cohorts may contain correlations that this null does not model.
- Detection can miss small, noisy, or weakly described groups; similar groups can merge. Benchmark confidence intervals are often broad.
- Disease leads are ranked from HPO annotations. In the benchmark, synthetic patients are generated from those same profiles, so lead agreement is circular and is not diagnostic accuracy.
- The app serves simulated aggregate data and does not accept patient records. Its `/match` endpoint compares submitted HPO IDs with precomputed clusters and stores nothing.

## Ethical considerations

Do not use results to diagnose, triage, or make care decisions. The prototype has no real-patient validation, and HPO annotations and simulated profiles may omit or overrepresent phenotypes. The interface labels disease results as possible leads and keeps the research disclaimer visible. Any future collection of patient information would require a separate privacy, consent, security, and governance design.

## Related work

- [Human Phenotype Ontology (HPO)](https://pubmed.ncbi.nlm.nih.gov/37953324/) provides a structured vocabulary for phenotypic features and disease annotations.
- [Semantic similarity in biomedical ontologies](https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1000443) reviews ontology-based similarity measures, including information-content approaches related to simGIC; PhenoPattern uses information-weighted set similarity for candidate discovery.
- [HDBSCAN](https://joss.theoj.org/papers/10.21105/joss.00205) is the density-based clustering method used to find candidate patient groups.
- [Benjamini–Hochberg](https://onlinelibrary.wiley.com/doi/full/10.1111/j.2517-6161.1995.tb02031.x) is the multiple-testing correction used to compute q-values.
