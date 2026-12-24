## Context

Tool pages are static, so a status has to arrive in the browser. `/api/services` already does that for missing keys. All calls to third parties with a quota go through `askService`.

## Decisions

- **One list of services** in `src/lib/services.ts`, readable by the browser, with the tools of each. A test fails when a tool names a third party that is in neither this list nor the short list of tools that ask many services.
- **Two domain registries**, for .com and .id. There are hundreds; these two cover most lookups here, and .id is often slow while .com is not.
- **`track(id, run)`** measures any request and stores the outcome. `askService` calls it when it is given `statusOf`, only with the real `fetch`, so unit tests neither need a database nor leave false statuses.
- **Storing is not awaited** and never fails a lookup.
- **Only the last check is kept.** A history needs a design of its own.
- **Checks look at the content**, not only at the status code, because crt.sh sends error pages.
- **20 seconds** as the time limit of a check. The tools wait up to 30, so a slow service is not called down too early.
- **The tool list marks Down only.** Slow is common and would fill the list with marks.

## Risks

- A service can fail between two checks. The time of the check is always shown.
- Every running copy of the app checks. One copy runs in production, and recent checks are skipped.
- Team Cymru is asked through Cloudflare, so it looks down when Cloudflare is.
