# Tasks

## 1. Skeleton

- [x] 1.1 Create the Next.js 16 app (TypeScript, App Router, `src/`, `output: 'standalone'`) with the versions in design.md, keeping `/docs/` in `.gitignore`; verify `pnpm install --frozen-lockfile`, `pnpm lint` and `pnpm typecheck` pass and `git check-ignore docs/PRD.md` succeeds
- [x] 1.2 Set up `node:test` through `tsx` as `pnpm test`; verify a sample test passes and a deliberately failing test exits non-zero
- [x] 1.3 Add `docker-compose.dev.yml` (Postgres 17 on `127.0.0.1`, a port that does not clash with mbelbimbel) and `.env.example`; verify `pnpm db:up` gives a reachable database

## 2. Basic operations

- [x] 2.1 Build the start-up configuration check for `DATABASE_URL` and `IP_HASH_SALT`; verify by test that errors name the variable and do not contain its value
- [x] 2.2 Build the lazy Drizzle connection, the `rate_limits` schema, and the first migration run on start; verify the table is created on an empty database and the app stops if a migration fails
- [x] 2.3 Build `/api/health`; verify 200 with the database up and 503 within about 2 seconds with it stopped
- [x] 2.4 Set the Content-Security-Policy in `next.config.ts` (Caddy adds the other security headers); verify with `curl -I` on a production build and no CSP violations in the browser console

## 3. Rate limit and tool wrapper

- [x] 3.1 Build IP selection from `X-Forwarded-For`, the IPv6 /64 cut, and the HMAC hash; verify with unit tests for IPv4, IPv6, chained headers and a missing header
- [x] 3.2 Build the atomic rate limit and periodic cleanup; verify with a Postgres test that 40 concurrent requests let exactly 30 through, a new window starts after reset, and expired rows are deleted
- [x] 3.3 Build `runTool` with the body size limit, validation, rate limit, error shape and safe logging; verify with tests for 400, 413, 429 with `Retry-After`, and 503 responses, and that logs do not contain the input

## 4. Design and catalog

- [x] 4.1 Set up colour tokens, fonts, the needed shadcn/ui components, and the page frame; verify text contrast of at least 4.5:1 and a visible focus indicator
- [x] 4.2 Fill `registry.ts` with the 20 tools from the PRD; verify by test that there are 20, slugs are unique, and every available tool has a component
- [x] 4.3 Build the input recogniser; verify with tests for every scenario in the `tool-catalog` spec
- [x] 4.4 Build the home page with the input, tool suggestions, and index per category; verify in a browser that a suggestion opens the tool with the input filled in and the input does not appear in the home page's network requests
- [x] 4.5 Build Ctrl+K search and its button; verify open, search, Enter, Escape and focus return using only the keyboard
- [x] 4.6 Build the `/tools/[slug]` route and the 404 page; verify unavailable tools and random slugs respond with 404

## 5. DNS Lookup

- [x] 5.1 Build domain normalisation and validation; verify with tests for URLs, uppercase, internationalised names, IPs, `localhost`, empty input and names that are too long
- [x] 5.2 Build the DoH client and `POST /api/tools/dns-lookup`; verify with tests using stubbed responses for success, missing domain, CNAME chain, partial failure and timeout, then one real lookup of `example.com`
- [x] 5.3 Build the page with the example input, result skeleton, results by type, and errors with a next step; verify each state in a browser
- [x] 5.4 Build the per-row copy button and JSON export; verify the clipboard content and that the downloaded file is valid JSON
- [x] 5.5 Write `README.md` covering local setup and how to add a tool; verify its commands run from a clean copy of the repo

## 6. Image and pipeline

- [x] 6.1 Create the `Dockerfile` and `.dockerignore` (UID 1001, no secrets, `docs` and `openspec` excluded); verify the build succeeds without secrets and the container is healthy with `read_only`, `cap_drop: ALL` and tmpfs as on the server
- [x] 6.2 Create `.github/workflows/deploy.yml` per design.md with a Postgres service for tests; verify it passes `actionlint` and its SSH command is `deploy telisik <sha>`

## 7. Server preparation (done by the owner)

- [x] 7.1 Point DNS for `telisik.ardwiinoo.my.id` at the server; verify with `nslookup`
- [x] 7.2 Confirm port 3002 is free, then run `newdb.sh`, `05-app-deploy.sh` and `06-caddy.sh` with the values in design.md; verify HTTPS responds 502 before the first release
- [x] 7.3 Create the Infisical project `telisik` (environment `prod`, OIDC identity) with `DATABASE_URL` and `IP_HASH_SALT`; verify the workflow's secret-fetching step succeeds
- [ ] 7.4 Create the GitHub environment `production`, restricted to `main`, with the secrets and variables the workflow uses; verify every name in the workflow is filled in

## 8. Release and final checks

- [x] 8.1 Make the first release by pushing to `main` once the owner approves, and make the GHCR package public; verify the workflow is green and `/api/health` responds 200 over HTTPS
- [x] 8.2 Check the production site at 360 px and desktop, by keyboard, and with reduced motion; verify every `tool-catalog` and `dns-lookup` scenario holds
- [x] 8.3 Check the rate limit in production with a forged `X-Forwarded-For`; verify the 31st request is still rejected
- [x] 8.4 Check the git history and image layers; verify they contain no secret values or `docs/` content
- [ ] 8.5 Check the production container (needs `sudo` on the server); verify its logs contain no user input and memory stays under 512 MB
