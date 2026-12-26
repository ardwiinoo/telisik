## Context

Username Checker already asks 272 sites and only counts clear answers. TikTok offers two official things without a key: an oEmbed API, and a creator profile embed. Checked on 2026-12-26:

- `GET https://www.tiktok.com/oembed?url=https://www.tiktok.com/@name` gives 200 for a profile that can be embedded and 400 for anything else. Private and underage accounts cannot be embedded either, so 400 does not mean that there is no account.
- `embed.js` replaces its placeholder with a frame of `https://www.tiktok.com/embed/@name` and sets its height from messages that the frame sends.

## Decisions

- **The frame without `embed.js`.** The script would run inside our page with access to everything on it. Because moving between pages keeps the policy of the first page, `script-src` would have to allow TikTok's hosts on every page, also those for passwords and tokens. The frame shows the same official embed, needs only `frame-src https://www.tiktok.com`, and cannot read our page. It is sandboxed and may not navigate our page away.
- **oEmbed first, from our server.** It is asked only when the user opens the tab. If TikTok says no, no frame is loaded at all.
- **The frame counts as shown when it reports its height.** A blocked frame fires `load` too, so that event proves nothing. Without a report within 20 seconds the tab says "Cannot be shown". A late report still shows the profile.
- **"Cannot be shown", never "no such account".** The tabs do not know more than that.
- **A shared search.** The route of Username Checker moves to `src/server/username-search.ts` with the list of sites, the limits and whether results are kept as options. Both tools have the same streaming, limits and rules for certain answers. The page parts move to `src/components/username-search.tsx`.
- **Categories Social, Video, Images and Blog**, about 115 sites, which takes well under half the time of the full list.
- **Nothing is stored.** No cache and no fragment in the address. A username that comes from the home page is filled in, removed from the address, and only checked after the user presses Check.
- **Accounts stay apart.** The server returns no name, photo or text of any account, only whether TikTok can show one. What the user sees in the TikTok tab is TikTok's own page, for that one account.
- **No scraping of profile content.** The owner allows it if needed. It is not: the search already reads whether a public page exists, and the platforms show the rest.

## Meta: what the next step needs

Read on 2026-12-26 in Meta's documentation. Not implemented.

| | Instagram Business Discovery | Facebook Page Plugin |
|---|---|---|
| Shows | Public fields of another business or creator account, such as followers and posts. Not personal accounts, not age-gated ones | A public Page. Not personal profiles, groups or Pages limited by country or age |
| Key | A Facebook user token of someone with an Instagram business or creator account | None mentioned |
| Permissions | `instagram_basic`, `instagram_manage_insights`, `pages_read_engagement`, and `ads_management` or `ads_read` when the role came through Business Manager | None |
| Token life | About 60 days for a long-lived user token, so it must be renewed | |
| Review | Not needed for an app that only serves the accounts of its owner. Needed, with Business Verification, for one that serves other businesses. The documentation does not say which of the two a public website with the token of its owner is | None mentioned |
| Cost for privacy | Telisik would receive profile data | Meta's frame or script loads in the visitor's browser |

## Risks

- TikTok may change the embed address. Then the tab says "Cannot be shown" and still links to the profile.
- TikTok sets cookies in its frame. The tab says that TikTok sees the visit before the frame loads.
