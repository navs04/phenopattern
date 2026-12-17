# Deploy PhenoPattern for free

Frontend: Vercel Hobby. API: Render Free Docker Web Service. The API serves committed, precomputed JSON; no database or persistent disk is needed. PhenoPattern remains a research prototype validated only on simulated data.

## 1. Deploy the API to Render

1. Choose **New → Web Service**, connect `<owner>/<repo>`, and set **Root Directory** to `backend`.
2. Select **Docker**, set **Dockerfile Path** to `Dockerfile`, and leave build/start commands blank.
3. Choose **Free** and set **Health Check Path** to `/health`.
4. Set these environment variables:

   | Name | Value |
   | --- | --- |
   | `DATA_DIR` | `/app/data` |
   | `CORS_ORIGINS` | `http://localhost:3000,http://127.0.0.1:3000` (temporary) |
   | `CORS_ORIGIN_REGEX` | leave unset initially |
   | `RATE_DEFAULT_PER_MIN` | `120` |
   | `RATE_SEARCH_PER_MIN` | `180` |
   | `RATE_MATCH_PER_MIN` | `20` |
   | `TRUST_PROXY_HEADERS` | `true` |
   | `TRUSTED_PROXY_HOPS` | `1` |

   Render supplies `PORT` automatically. Deploy and copy the service URL, such as `https://<service>.onrender.com`.

## 2. Deploy the frontend to Vercel

1. Import `<owner>/<repo>` and set **Root Directory** to `frontend`; use the detected Next.js settings.
2. Before the first build, set `NEXT_PUBLIC_API_URL` to the Render URL, without a trailing slash.
3. Deploy and copy the production origin, such as `https://phenopattern.vercel.app`.

Vercel Hobby is for personal, non-commercial use and cannot connect to GitHub organization-owned repositories. Check your repo owner before proceeding. [Vercel plan and limits](https://vercel.com/docs/plans/hobby), [Vercel general limits](https://vercel.com/docs/limits).

## 3. Set CORS on Render

In Render → service → **Environment**, replace `CORS_ORIGINS` with your exact Vercel production origin. For this project:

```text
https://phenopattern.vercel.app
```

To allow Vercel previews, set `CORS_ORIGIN_REGEX` to:

```text
^https://phenopattern-[a-z0-9-]+\.vercel\.app$
```

The regex must match the whole origin. Origins are explicit; wildcards and credentials are disabled. Save changes and wait for Render to redeploy.

Keep `TRUST_PROXY_HEADERS=true` and `TRUSTED_PROXY_HOPS=1` on Render. Render appends the visitor IP to `X-Forwarded-For`; choosing the rightmost entry ignores spoofable leftmost values. If another proxy is added, verify its behavior and adjust the hop count. [Render proxy behavior](https://render.com/articles/how-render-handles-ddos-attacks), [additional header details](https://render.com/articles/how-to-proxy-analytics-through-your-own-domain).

For local Compose development, copy `.env.example` to `.env`. The Compose file sets local CORS and mounts API data read-only.

## Update precomputed data

Only do this when publishing new results. `make data` is needed only if refreshing the local HPO source files.

```sh
make data       # optional; downloads HPO files
make detect
make backend-data
git add backend/data
git commit -m "Update precomputed research results"
git push
```

Review changed files before committing. The live API does not run detection; it serves the committed aggregate files.

## Verify the deployment

```sh
export API='https://<service>.onrender.com'
export WEB='https://phenopattern.vercel.app'

curl -i "$API/health"
curl -i "$API/clusters"
curl -i "$API/terms/search?q=seizure"
curl -i -X POST "$API/match" -H 'Content-Type: application/json' --data '{"hpo_terms":["HP:0001250"]}'
curl -i -X OPTIONS "$API/match" -H "Origin: $WEB" -H 'Access-Control-Request-Method: POST' -H 'Access-Control-Request-Headers: content-type'
```

Check for health status `ok`, successful endpoint responses, and an `access-control-allow-origin` header matching `$WEB`. The match response should include its disclaimer and `"stored":false`.

To check the `/match` limit, run this once after the server wakes. With a fresh window and no other requests from your IP, expect 20 responses with status `200`, then `429` with `Retry-After`:

```sh
for i in $(seq 1 21); do
  curl -sS -o /dev/null -w '%{http_code}\n' -X POST "$API/match" \
    -H 'Content-Type: application/json' --data '{"hpo_terms":["HP:0001250"]}'
done
```

## Limits and troubleshooting

- **Cold start:** Render may take about a minute to wake. The frontend shows a wake banner and retries; `/health` also wakes the API.
- **CORS error:** check the browser's exact origin against `CORS_ORIGINS` or the full-match preview regex, then wait for Render to redeploy.
- **Wrong API URL:** `NEXT_PUBLIC_API_URL` is embedded at build time; change it in Vercel and redeploy.
- **429:** wait for `Retry-After`. Limits are in-memory, per IP and per process; they reset on restart.
- **Startup failure:** check Render logs for missing or invalid JSON in `backend/data`.
- **Memory:** one worker is configured. Local app-process peak RSS was 70,432 kB after loading 19,146 terms and exercising search/match functions; this was not a Docker or Render measurement. The free instance limit is 512 MB.
- **Logs and privacy:** Uvicorn access logs are disabled because search terms appear in URLs. The app does not log request bodies or symptom lists; `/match` stores nothing.
