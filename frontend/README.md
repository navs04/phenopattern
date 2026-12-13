# PhenoPattern web app

Next.js (App Router) + TypeScript + Tailwind CSS v4 + Framer Motion + TanStack Query. **Research prototype on simulated
data only. Not medical advice.**

```bash
cd frontend
cp .env.example .env.local        # NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
npm install
npm run dev                       # http://localhost:3000  (start the API first: make backend-run)
npm run typecheck                 # tsc --noEmit
npm test                          # logic tests (Node >= 22.6, no extra tooling)
npm run build
```
Open the site at `http://localhost:3000` (the API allows that origin and `http://127.0.0.1:3000`).

## Structure
```
src/app/            routes: / , /clusters , /clusters/[id] , /try , /how-it-works , /benchmark
src/components/     ui/ (button, card, badge, skeleton, icons), layout/, landing/, clusters/, match/, how/, benchmark/, motion/, feedback/
src/lib/            api.ts (typed client), queries.ts (TanStack hooks), retry.ts, wake.ts, format.ts, graph-layout.ts,
                    picker.ts, toy-null.ts, benchmark.ts (parser), limitations.ts, types.ts
src/design/tokens.ts + src/app/globals.css   design tokens (CSS variables; light and dark)
tests/              node:test tests for everything in src/lib plus the colour tokens
```

## Design decisions worth knowing
* **Free-tier cold starts:** every page pings `/health`; after 2.5 s a banner explains the server is waking up. Queries retry
  patiently (1, 2, 4, 8 s backoff) for network errors, timeouts, 5xx and 429, and never for 404/422.
* **Accessibility:** colour pairs (including tinted badges) are checked against WCAG AA by `tests/tokens.test.ts`; skip link,
  visible focus, `aria-live` result counts, keyboard-operable graph with a text alternative, reduced motion respected in CSS and JS.
* **Honesty in the UI:** a disclaimer banner on every page; disease leads are labelled "possible leads", with a "match strength"
  band that never says "confidence"; non-significant clusters and near misses are shown, not hidden.
* **Privacy:** symptom lists are sent only in a POST body (never in a URL) and are never cached by the query layer.

## Deviations from the original plan (cuts, stated honestly)
* **Constellation graph uses a small hand-written force layout (SVG), not `react-force-graph`:** it is about 100 lines, deterministic,
  unit-tested, keyboard accessible, and has no extra dependency. Swap in a library later if you want physics and drag.
* **UI components are shadcn/ui-style but hand-written** (class-variance-authority + tailwind-merge) because the shadcn CLI needs
  network access. `npx shadcn add button card badge` would replace them.
* **Icons are inline SVG**, not an icon package.
* **Charts use Recharts** (benchmark page only). Each chart is paired with the same numbers as an HTML table, and renders after mount because Recharts needs a measured container.
* **Lint is not configured yet** (`npm run typecheck` is the gate). **No Content-Security-Policy yet** (Next's inline scripts make a
  correct CSP a separate task). Filters are not synced to the URL.

## What was and was not verified before you got this
Verified by the author: the logic tests, a strict TypeScript check of all source with stubbed third-party types, and server-side
rendering of every component in loading/error/empty/success states against realistic data. The step-6a build was run by the user (`next build` passed on Next 15.5). **Not verified for 6b:** a real `next build`,
Tailwind v4 output, Framer Motion/Next/TanStack API usage against the real packages, visual appearance, and pointer/keyboard
interaction in a browser. Those are what your first `npm run build` and `npm run dev` check.
