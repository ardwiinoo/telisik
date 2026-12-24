## Context

PRD phase 3 sets the levels, the light behind the card and the conditions. It lifts the rule against gradients for this component only.

## Decisions

- **The text stands on a solid card.** The light is behind it and never under text.
- **`@property` for one colour per level**, so that a single transition of 800 ms changes the whole light. `@starting-style` lets it start from neutral without a script. Older browsers show the colour at once.
- **What repeats only uses opacity.** Animated custom properties repaint on every frame, so the pulse and the sweep use `opacity` and `transform`, which the browser can do without repainting. That matters on slow phones.
- **No blur filter**, for the same reason. The gradients fade out by themselves.
- **Every verdict ends with what to do.** Research on warnings shows that people ignore them when they do not know how to go on.
- **Failed has a dashed edge and no colour**, so it cannot be mistaken for a good result.
- **Info for tools without a judgement** stays as it is today: DNS, formatters and decoders do not get a card around their result.

## Rules per tool, approved on 2026-12-24

| Tool | High risk | Needs a look | No signs of danger |
|---|---|---|---|
| Scam Chat Checker, Job Offer Checker | one strong sign or two medium | one medium or three weak | none of these |
| Online Shop Checklist | a warning sign that costs money | a point failed or not checked | all points right |
| URL Scanner | marked malicious | imitates a brand or has a score | neither |
| File Hash Checker | three scanners or more | one or two, or the file is unknown | known and none |
| File Type Checker | a program behind another name | name and content differ | they agree |
| IP Reputation | score 50 or more | score 1 to 49, or recent reports | no reports |
| Email Header Analyzer | sender check failed | a check is missing | all passed |
| QR Code Reader, Lookalike Characters | imitates a known name | hidden or mixed letters, short link | nothing found |
| Lookalike Domains | the name itself imitates a brand | lookalikes are registered | none |
| Password Breach Check | found in a leak | | not found |
| Password Strength | very weak or weak | not strong enough, reasonable | strong |
| Domain Age | younger than 30 days | younger than a year | older |
| SSL Checker | not valid or expired | expires within two weeks | valid |
| Email Blocklist Checker | on two lists or more | on one, or a list did not answer | on none |
| Security Headers, HSTS, Cookie, SPF/DMARC | | something is missing | complete |

A level never gets better because something could not be checked. When the main check fails, the level is Could not be checked.

Cases the table leaves open:

- **QR Code Reader:** a link to a program and a payment code with a wrong checksum are High risk. The key of a two-step login and a link over http need a look. Payments, Wi-Fi, contacts and plain text are Info, because nothing in them shows who made them.
- **File Type Checker:** a program under its own name needs a look, and so does a damaged archive. An unknown type could not be checked.
- **Email Header Analyzer:** when DMARC passed, a failed SPF or DKIM only needs a look, because forwarding breaks them for honest mail.
- **Online Shop Checklist:** Info until the first answer.
- **Domain Age:** an unregistered domain is Info, an unknown age could not be checked.
- **Cookie Checker:** missing means tracking without consent, no Secure, a session that scripts can read, or a cookie that browsers refuse.
- **SPF and DMARC:** a missing address for reports does not count, because it does not let forged mail through.
- **HSTS:** a domain on the preload list is complete whatever its header says.

Where it is: a tool returns a `Judgement` (level, title, reasons, advice). Server tools pass it as `judge`, reports carry it as their `notice`. The card stays on the page from loading to result, so the light goes from one into the other. A report in the cache keeps its old shape, so the cache name of Lookalike Domains got a number.

## Risks

- Green can be read as "safe". The label says what was not found, and the text says it is no guarantee.
- The rules above are the first version. They are tested and in one place per tool.
