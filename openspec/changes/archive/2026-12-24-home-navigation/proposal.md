## Why

With 100 tools the home page is one long list of text. The owner drew a new layout: one large input, categories that stay in view, and tools that can be recognised by an icon.

## What Changes

- The main input is larger, with its button inside. It also finds tools by name, because people type "qr" there too.
- The tools opened last are one press away. Only their names are kept, in the browser, and they can be cleared.
- Categories stay in view while scrolling: beside the list on wide screens, as a row above it on phones. They jump to a section and show which one is on screen.
- Tools have an icon and stand in two columns on wide screens. Anti-fraud comes first.
- Searching happens in the tool search (Ctrl+K), which now finds words in any order, as the list did. **The search field and category menu above the list are removed.** On phones the home page has a field that opens the search.

Out of scope: another language. The drawing has Indonesian texts, but the site stays in English as decided at the start.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `tool-catalog`: categories, search, recent tools, and names in the main input.
- `tool-favourites`: favourites are the first section of the list.

## Impact

`tool-list`, `tool-search`, `smart-input`, the order of `CATEGORIES`, a new `src/tools/icons.ts`, and a small shared store for lists in the browser. No new dependency.
