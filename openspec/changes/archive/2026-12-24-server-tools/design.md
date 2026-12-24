# Design

## Context

DNS Lookup set the pattern: `runTool` handles size, validation, rate limit, errors and logs, and a client component calls it. This change adds two kinds of server tools: those that ask a fixed third party, and those that open an address chosen by the user. The second kind is the largest security risk in the product, because the app shares a Docker network and a server with other services.

## Goals / Non-Goals

**Goals:** eleven tools that work or explain why they do not; no path from user input to a private address; third-party quotas that survive public use.

**Non-Goals:** service status, Username Checker, running a page's scripts ourselves, authenticated scans.

## Decisions

### safe-fetch is built on `node:http` and `node:https`
The check must apply to the address that is actually connected to. Resolving first and then calling `fetch` leaves a gap in which DNS can answer differently (DNS rebinding). `http.request` accepts a `lookup` function, so the same answer is checked and used. `fetch` with a custom undici dispatcher could do this too, but would add a dependency that must match the version inside Node.

- Every address returned must be public. One private address among several rejects the host.
- Addresses written in the URL skip `lookup`, so they are checked separately, after the URL parser has normalised forms such as `0x7f.1` or `2130706433`.
- IPv6 is allow-listed to `2000::/3` minus tunnelling and documentation ranges, so mapped, NAT64 and link-local forms are refused without listing each.
- Only ports 80 and 443. This stops the server from being used as a port scanner, including against its own public address. Links on other ports are refused with an explanation.
- Redirects are followed by our own code, at most 10, with the full check each time. User names, passwords and cookies are never sent on.
- One deadline covers the whole chain. Size is counted after decompression, so a compressed bomb is cut off too.
- Errors carry the hops so far, so Short Link Expander can show where a chain broke.

### Cache keys are keyed hashes
`cache(tool, input_hash, result, expires_at)`. The hash uses `IP_HASH_SALT` with a prefix, so entries cannot be matched to guesses without the secret. Results do contain the checked name, but nothing about who asked. Failures are never cached. If the cache cannot be read or written, the lookup still runs. The rate limit is counted before the cache is read, which keeps the rule simple and the limit predictable.

### Lifetimes and limits

| Tool | Limit per IP | Cached for |
|---|---|---|
| WHOIS / RDAP | 20 per minute | 1 hour |
| Subdomain Finder | 10 per minute | 24 hours |
| SPF/DMARC Checker | 20 per minute | not cached |
| IP Info | 30 per minute | 24 hours |
| IP Reputation | 30 per hour | 6 hours |
| URL Scanner | 5 per hour, progress checks 60 per minute | not cached |
| File Hash Checker | 10 per hour | 24 hours, unknown files 1 hour |
| Short Link Expander, Security Headers, Tech Detector | 20 per minute | not cached |
| Web Archive | 10 per minute | 6 hours |

Tools for checking your own website are not cached, because people run them again right after a fix.

### WHOIS uses the IANA bootstrap file
rdap.org is a redirector to the registries. It limits clients to 10 requests in 10 seconds, blocks some networks, and advises regular users to read IANA's file. We read that file, cache it for a day in the `cache` table, and ask the registry through safe-fetch. Some registries, such as `.io` and `.de`, are not in the file. The tool says so and links to IANA's page for that ending.

### Subdomain Finder depends on crt.sh alone
crt.sh is often overloaded and answers 502, 429 or 404. One retry and a 24 hour cache soften that. A second source is left out: it would need its own terms and quota.

### urlscan.io scans are unlisted
"Private" scans can be opened only by the account that made them, so users could not see the full report. "Unlisted" scans are hidden from the public and from search, but customers of urlscan Pro can see them. The page says this before anyone submits a link. The browser polls our server, which polls urlscan.io, so no request is held open for a minute.

### File hashes are computed in the browser
WebCrypto needs the whole file in memory, so files are limited to 256 MB. Users can paste a hash for larger ones.

### Own signature list for Tech Detector
The well-known open lists are under GPL or no longer maintained in the open. About 50 signatures of common products, each with the evidence shown, are enough to be useful and easy to check.

### Missing keys
Pages are built without secrets, so whether a key exists is only known at run time. `/api/services` tells the page which tools are not configured, and the tool's own endpoint answers 503 `not_configured`. The startup log names the missing variables.

### Shared client component
All these tools share one flow: field, example, validation, skeleton, error with retry, heading with export. It moves into one component, and DNS Lookup uses it as well.

## Risks / Trade-offs

- [A signature list and header checks can be wrong] → show the evidence, and say what was not checked.
- [IANA or registry data in unexpected shapes] → parse only the fields shown, and treat the rest as absent.
- [Tools that need a key cannot be tested against the real service yet] → test against the documented responses, and check them once the keys exist.
- [safe-fetch reveals the server's IP to the site opened] → accepted; it is what such a tool is for.

## Migration Plan

The migration only adds a table, so the previous version keeps working after a rollback. API keys can be added later without a code change.

## Open Questions

None that block the work. API keys are to be provided by the owner.
