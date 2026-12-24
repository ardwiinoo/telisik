## Why

Many tools depend on third parties that are regularly slow or down, crt.sh most of all. Today a user finds out only by waiting for an error. This was planned in phase 1 and left for after the tools.

## What Changes

- A `/status` page that shows every third party as Up, Slow, Down or Not checked, with its response time, the time of the check and the tools that need it.
- A status line on the page of each tool that depends on such a service, and a mark in the tool list when one is down.
- Checks every five minutes for services without a quota. Services with a quota are judged by the requests that users make anyway.
- A `service_status` table with the last check of each service.
- `/api/services` returns the statuses next to the missing keys it already returns.

Out of scope: history, uptime percentages, alerts, and services that a tool asks in bulk (public DNS services, blocklists, username sites), because those tools already show each answer.

## Capabilities

### New Capabilities

- `service-status`: checking third parties and showing whether they work.

### Modified Capabilities

None.

## Impact

One new table and migration, `src/server/status.ts` and `src/server/probes.ts`, a timer at startup, the tool page, the tool list, the layout (link in a footer). No new dependency or key. About ten small outgoing requests every five minutes.
