# Proposal

## Why

Developers and investigators keep pasting tokens, logs and configuration into websites that upload them. Telisik already converts text without sending it anywhere, so the everyday developer tools belong there too. With 49 tools, people also need a quick way back to the few they use.

## What Changes

- Twelve developer tools: JSON Formatter, XML Formatter, SQL Formatter, YAML Converter, JSON to CSV, Regex Tester, Text Diff, UUID Generator, Timestamp Converter, Cron Explainer, User-Agent Parser and Chmod Calculator.
- Two tools for passwords and secrets: Bcrypt and AES Encryption.
- Favourites: any tool can be starred, and starred tools come first on the home page.
- The shared text tool page learns to wait for a button, take a longer second text, and show label and value rows and differences.

Out of scope: the other phase 2 categories, and the status page and Username Checker that remain from phase 1.

## Capabilities

### New Capabilities

- `developer-tools`: what each developer tool does.
- `text-encryption`: hashing passwords with bcrypt and encrypting text with a password.
- `tool-favourites`: starring tools and finding them again.

### Modified Capabilities

- `text-tools`: slow conversions wait for a button instead of running on every key.

## Impact

- **Code**: fourteen folders under `src/tools/`, the shared text tool page, the home page and tool pages.
- **Dependencies**: `yaml` (ISC), `sql-formatter` (MIT) and `bcryptjs` (BSD-3-Clause), each downloaded only on its own page.
- **Third-party services, server and database**: no change.
