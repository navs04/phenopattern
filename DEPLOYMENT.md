# PhenoPattern free-tier deployment

This guide deploys the frontend to Vercel Hobby and the precomputed, read-only API to a Render Free Docker Web Service. The project remains a research prototype validated only on simulated data; the existing medical disclaimers remain in the app. No database or persistent disk is used.

## Before you start

- This path costs $0/month only while you stay inside each service's free limits. Do not add a payment method. Render suspends free services when included capacity is exhausted if no payment method is attached. Recheck the limits below before starting.
- Vercel Hobby is limited to personal, non-commercial use. Do not use this plan if this project falls outside that condition.
- Check the GitHub repository owner before starting: current Vercel limits state Hobby projects cannot connect to repositories owned by GitHub organizations. If `<owner>` is an organization, the requested Git integration may not fit this $0 path; verify Vercel's current rule before setup.
- Push this repository to GitHub first. Replace `<owner>/<repo>` in the steps with the real repository path.
- `frontend/package-lock.json` is committed; builds use `npm ci` for locked frontend dependencies.

## 1. Create the Render API

1. In Render, choose **New → Web Service**, connect GitHub, and select `<owner>/<repo>`.
2. Set **Root Directory** to `backend`. Set **Language/Runtime** to **Docker** and Dockerfile path to `Dockerfile` (relative to the root directory). Do not set a build command or start command; the Dockerfile supplies both.
3. Choose the **Free** instance type. Set **Health Check Path** to `/health`.
4. Add these environment variables. `PORT` is assigned by Render; the image reads it automatically.

   | Key | Value |
   | --- | --- |
   | `DATA_DIR` | `/app/data` |
   | `CORS_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` (temporary; update after Vercel deploy) |
   | `CORS_ORIGIN_REGEX` | leave unset initially |
   | `RATE_DEFAULT_PER_MIN` | `120` |
   | `RATE_SEARCH_PER_MIN` | `180` |
   | `RATE_MATCH_PER_MIN` | `20` |
   | `TRUST_PROXY_HEADERS` | `true` |
   | `TRUSTED_PROXY_HOPS` | `1` |

5. Deploy. Copy the service URL, for example `https://<service>.onrender.com`. Check `https://<service>.onrender.com/health` after the first startup.

The API image installs only `backend/requirements.txt`, constrained by the exact versions in `backend/constraints.txt`. It runs one Uvicorn worker as a non-root user, with `--no-access-log`. The app itself does not log query strings or request bodies; `/match` stores nothing and symptom lists are not logged. This prevents Uvicorn's normal access log from persisting `/terms/search?q=...` values in hosting logs.

The service loads committed JSON at startup. Its filesystem is ephemeral and not writable for persistent state; there is no runtime data generation. Missing/corrupt required files make startup fail with an exception naming the file, visible in Render deploy logs.

## 2. Create the Vercel frontend

1. In Vercel, import `<owner>/<repo>` as a project.
2. Set **Root Directory** to `frontend`; use the detected **Next.js** framework and defaults for install/build commands.
3. Before the first deployment/build, add `NEXT_PUBLIC_API_URL` with the Render URL from step 1, with no trailing slash (for example `https://<service>.onrender.com`). This variable is embedded into the browser bundle at build time. If it is wrong or later changes, update it and redeploy.
4. Deploy and copy the production origin shown by Vercel, for example `https://phenopattern.vercel.app`.

The current layout imports `Inter` and `Fraunces` through `next/font/google`: Vercel's build needs outbound internet access to Google Fonts to fetch these assets. Next.js documents that these font files are downloaded at build time and self-hosted, so visitors do not make Google requests. No Google account is needed. No analytics or tracking are configured. (Official [Next.js 15 font documentation](https://nextjs.org/docs/15/app/api-reference/components/font), checked 2026-12-17.)

## 3. Set production and preview CORS

Back in Render → service → **Environment**:

- Set `CORS_ORIGINS` to the exact Vercel production origin, e.g. `https://phenopattern.vercel.app` (no path or trailing slash). Keep localhost origins too only if you want local development against the deployed API: `https://phenopattern.vercel.app,http://localhost:3000,http://127.0.0.1:3000`.
- To allow Vercel preview deployments, set `CORS_ORIGIN_REGEX` to an anchored expression matching only your project previews, e.g. `^https://phenopattern-[a-z0-9-]+\.vercel\.app$`. Replace `phenopattern` with the actual stable project prefix. Render/FastAPI matches this expression against the entire Origin string; test a real preview URL. Avoid broad patterns and `.*vercel.app`.
- Keep `TRUST_PROXY_HEADERS=true` and `TRUSTED_PROXY_HOPS=1` on Render. Render documents that its ingress appends the visitor IP to `X-Forwarded-For` and also sends `True-Client-Ip` / `CF-Connecting-Ip`; choosing the rightmost entry avoids trusting spoofable leftmost input. If you put another proxy/CDN in front of Render, confirm its append behavior and adjust the hop count. The app falls back to the socket peer when the configured entry is missing or not a valid IP.
- CORS is explicit and does not allow credentials. Never set an origin wildcard.

Save the variables and allow Render to redeploy. Local development uses the two localhost origins in `backend/.env.example`. For Compose, copy root `.env.example` to `.env`; the compose file sets the API container's data path and localhost CORS explicitly.

## 4. Regenerate and redeploy precomputed data

Run detection locally when intentionally updating the published synthetic cohort results:

```sh
make data       # only if the local HPO-derived package data needs refreshing; downloads HPO
make detect
make backend-data
git status --short
git add backend/data
git commit -m "Update precomputed research results"
git push
```

`make detect` uses the local processed HPO files and writes result JSON; `make backend-data` copies benchmark artifacts and plots. Review the changed JSON and plots before committing. The API serves only these committed aggregate files; it does not run the detection pipeline online. HPO source downloads require internet access but no HPO account; the download is not part of deployment or CI.

## 5. Post-deploy verification

Set shell variables to your actual URLs:

```sh
export API='https://<service>.onrender.com'
export WEB='https://<project>.vercel.app'
```

Call these once in order; the first request after idle may wait for Render to start:

```sh
curl -i "$API/health"
curl -i "$API/clusters"
curl -i "$API/terms/search?q=seizure"
curl -i -X POST "$API/match" -H 'Content-Type: application/json' --data '{"hpo_terms":["HP:0001250"]}'
curl -i -X OPTIONS "$API/match" -H "Origin: $WEB" -H 'Access-Control-Request-Method: POST' -H 'Access-Control-Request-Headers: content-type'
```

The health response should contain `"status":"ok"`. The preflight should include `access-control-allow-origin: <WEB>` and should not include `access-control-allow-credentials: true`. Confirm the match response retains its research disclaimer and `"stored":false`.

To verify the configured match limit (this consumes 21 requests from your IP; run only after the service is awake):

```sh
for i in $(seq 1 21); do
  code=$(curl -sS -o /tmp/phenopattern-match.json -w '%{http_code}' -X POST "$API/match" \
    -H 'Content-Type: application/json' --data '{"hpo_terms":["HP:0001250"]}')
  printf '%s ' "$code"
done
printf '\n'
```

With a fresh rate-limit window and no other requests from that IP, expect twenty `200` responses then `429`; the blocked response has a `Retry-After` header. Calls from the same public IP share a bucket. Wait one minute before normal use after this check.

Finally open `$WEB`, confirm the status banner recovers after cold start, and check browser devtools for successful API requests without CORS errors.

## Cold starts, logs, and troubleshooting

- Render Free sleeps after 15 minutes without inbound traffic and can take about one minute to wake. The frontend shows a waking banner after 2.5 seconds. Its request timeout is 25 seconds and the shared retry policy backs off for 1, 2, 4, 8, 8, and 8 seconds (plus request time); this gives a cold start up to a minute ample retry opportunity. `GET /health` wakes the service and does not use a rate limit.
- The Docker command performs no data generation. Startup loads the JSON data once, creates the in-memory search index, then serves `/health`. The app has one worker and no background worker. Search queries appear in request URLs, so Uvicorn access logs are disabled; do not add request-body or symptom logging.
- **CORS error:** verify the browser's exact Origin is in `CORS_ORIGINS`, or matches the entire `CORS_ORIGIN_REGEX`; origins include scheme and host, not a path. Save Render env changes and wait for redeploy.
- **Frontend calls the wrong API:** `NEXT_PUBLIC_API_URL` is inlined at Vercel build time. Correct it in Vercel and redeploy; a runtime-only variable edit does not rewrite the existing bundle.
- **429:** check whether multiple visitors share one public IP, then wait for the `Retry-After` interval. The limiter is in memory, per process, and resets on restart.
- **Out of memory/restarts:** free instances have 512 MB RAM and 0.1 CPU. Keep one worker, avoid adding runtime ML dependencies or online detection, and inspect Render logs for restarts. Docker RSS could not be measured because the local Docker daemon is unavailable. A direct app-process measurement in the backend virtualenv (not the Docker image) loaded 19,146 terms in 0.296 s with 70,420 kB peak RSS; after exercising the search and matching functions peak RSS was 70,432 kB. This is an observed host-process figure, not a Render measurement or a test of HTTP requests.
- **No health response:** inspect Render deploy logs for missing/corrupt JSON or image build errors. Confirm all five required data JSON files are included in `backend/data` and that the configured health path is `/health`.

No `render.yaml` Blueprint is included. This guide uses the requested dashboard setup, and current public Blueprint documentation does not explicitly guarantee that a new free Blueprint deploy can be completed without a payment method; the $0/no-card requirement takes precedence over adding an unverified shortcut.

## Limits to re-verify

Checked against current official pages on **2026-12-17**. Plans and quotas change; recheck these pages and your account dashboard before deploying. Render free limits have a no-card fallback that suspends services when included capacity is exhausted; do not add a card to avoid suspension.

The Docker Official Image listings currently include `python:3.12-slim` and `node:22`; CI references the current major releases of checkout, setup-python, and setup-node. These mutable tags/major refs are intentionally used per the brief, so future builds may receive updated patch releases. Sources checked 2026-12-17: [Python image tags](https://hub.docker.com/_/python/tags?name=3.12), [Node image tags](https://hub.docker.com/_/node/tags?name=22), [checkout releases](https://github.com/actions/checkout/releases), [setup-python releases](https://github.com/actions/setup-python/releases), [setup-node releases](https://github.com/actions/setup-node/releases). Render's proxy documentation and article checked the same date report its ingress appends visitor IP to `X-Forwarded-For` and also supplies `True-Client-Ip` / `CF-Connecting-Ip`: [Render DDoS headers](https://render.com/articles/how-render-handles-ddos-attacks), [Render proxy header behavior](https://render.com/articles/how-to-proxy-analytics-through-your-own-domain).

| Service | Current documented limit / condition | Official source |
| --- | --- | --- |
| Render Free Web Service | 0.1 CPU, 512 MB RAM; sleeps after 15 idle minutes; about one minute to wake; 750 instance hours per workspace/month; no persistent disk. The current Hobby workspace plan lists 5 GB bandwidth/month. The current public pages do not state a fixed pipeline-minute allowance: check the Render Billing dashboard. Free services/builds are suspended/paused at included caps without a payment method. | [Free instances](https://render.com/docs/free), [compute plans](https://render.com/docs/compute-plans), [workspace pricing](https://render.com/pricing) |
| Vercel Hobby | Free for personal/non-commercial use only. Includes 100 GB Fast Data Transfer. Current general limits are 45 minutes per build, 100 deployments/hour and 100/day. The current docs do not publish a monthly build-minute allowance (older plan summaries may differ); Hobby has monthly resource allotments and pauses usage at caps. Hobby cannot connect to GitHub organization-owned repositories. | [Hobby plan](https://vercel.com/docs/plans/hobby), [fair use guidelines](https://vercel.com/docs/limits/fair-use-guidelines), [limits](https://vercel.com/docs/limits) |
| GitHub Actions | Standard GitHub-hosted runner usage is free for public repositories. GitHub Free personal accounts currently include $12/month in compute for private repo Actions and cloud sandbox usage; at the standard Linux runner's published $0.006/minute rate, that is roughly 2,000 Linux minutes, but runner multipliers and eligible usage affect the conversion. Other plans differ. Without a payment method, additional usage is blocked. | [GitHub plans](https://docs.github.com/en/get-started/learning-about-github/githubs-plans), [Actions billing and usage](https://docs.github.com/en/actions/concepts/billing-and-usage), [billing](https://docs.github.com/en/billing/concepts/product-billing/github-actions) |

## External accounts and services

| Service/resource | Needed? | Account/payment |
| --- | --- | --- |
| GitHub repository and Actions | Needed to host source and run CI | GitHub account required; standard Actions on a public repo currently free. Private-repo allowances depend on plan. |
| Vercel Hobby | Needed for frontend hosting | Vercel account required; no card for this Hobby setup. Subject to non-commercial personal-use restriction. |
| Render Free Web Service | Needed for API hosting | Render account required; no card for this free setup. |
| Google Fonts at build time | Build-time outbound fetch via `next/font/google`; font files are bundled into the frontend output | No account required; internet access required during Vercel build. |
| Python/npm package registries | Needed at build/CI time for dependencies | Public registry access; no account for these packages. |
| Docker Hub/Python image registry | Docker pulls `python:3.12-slim` at image build time (Render or local Docker) | Public image; no account expected for normal pulls, subject to registry rate limits. |
| HPO download host | Only when running `make data` locally to refresh source files | Internet access; no account expected. Not used by the running app or regular deployment. |

## Final check

This deployment uses no paid database, persistent disk, analytics, API key, or other paid add-on. Do not attach a payment method to Render or upgrade Vercel for this path. Required accounts/services are GitHub, Vercel, and Render as listed above. The public web app is still only a simulated-data research prototype, not medical advice or a diagnostic tool.
