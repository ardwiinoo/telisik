# Proposal

## Why

Telisik will offer 20 OSINT and security tools under the theme "check before you trust", but the repo is still empty. This change builds the foundation up to one real tool (DNS Lookup) usable over HTTPS, so the other 19 tools only have to follow a pattern already proven in production.

## What Changes

- A single-service web app with PostgreSQL, automatic migrations on start, and a health endpoint.
- The "investigation desk" base design: dark, dense, one accent colour, monospace for data, comfortable at 360 px and by keyboard.
- A catalog of all 20 tools. Tools that are not built yet are shown as "Not available yet" and cannot be opened.
- A home page with one input that recognises a domain, IP, URL or username and suggests tools, plus tool search with Ctrl+K.
- The first tool: DNS Lookup, with per-row copy and JSON export.
- Rate limiting per IP and per tool. **Brought forward from phase 3**, because DNS Lookup is already public in this phase.
- An automatic deploy pipeline from `main`, following the mbelbimbel pattern.
- All site copy is in English. Tool names that are Indonesian in the PRD get English names.

Out of scope for this change:

- The other 19 tools, `safe-fetch`, and the `cache` table (phases 2 and 3).
- Service status badges, the `service_status` table, and the `/status` page (phase 4). Badges stay hidden until real checks back them.

## Capabilities

### New Capabilities

- `tool-catalog`: the tool list, home page, input recognition, keyboard search, and display rules shared by all tool pages.
- `dns-lookup`: looking up a domain's DNS records, including result and error handling.
- `rate-limiting`: limiting requests per IP and per tool without storing the original IP.
- `platform-operations`: service health, migrations, configuration secrecy, log privacy, security headers, and automatic deploys.

### Modified Capabilities

None.

## Impact

- **Code**: the whole app skeleton, the `Dockerfile`, and the GitHub Actions workflow are new files.
- **Dependencies**: Next.js 16, React 19, Drizzle ORM, PostgreSQL, Tailwind CSS 4, shadcn/ui, Motion.
- **Third-party services**: Cloudflare DNS over HTTPS, no API key.
- **Server**: one new Postgres database and role, local port 3002, one Caddy site, one deploy key dedicated to Telisik.
- **Secrets**: `DATABASE_URL` and `IP_HASH_SALT`. API keys for other services are not needed until phase 3.
