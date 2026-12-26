## Why

Most scams in Indonesia start with a message from an unknown mobile number. The official places to look such a number up or report it are spread over three sites, and most people do not know which one is for what.

## What Changes

- A new tool, Scam Number Checker (Anti-fraud), takes an Indonesian mobile number and, if the user wants, the message that came from it.
- The number is checked and written in the international form with +62.
- The message is read in the browser for signs of a scam, with the rules of Scam Chat Checker and Job Offer Checker.
- Buttons lead to aduannomor.id, cekrekening.id and iasc.ojk.go.id, each with what it is for.
- The page says that no report does not mean safe, and never shows who owns a number.
- Scam Chat Checker learns the patterns that were missing: pressure to transfer money, "dapat hadiah", and fees for a job.

## Capabilities

### New Capabilities

- `scam-number-checker`: checks a mobile number and its message, and leads to the official sites.

### Modified Capabilities

- `scam-awareness`: finds pressure to pay and fees asked for a job.

## Impact

One tool folder in the browser and changes to the shared rules. No request, key, library or migration.
