## Why

Tools that judge a risk say so in a line of text with a thin edge in red, amber or grey. "Nothing found" and "could not be checked" look alike, and each tool chose its own words. Users should see at a glance how serious a result is and what to do next.

## What Changes

- One component, `VerdictAura`, shows the result of every tool that judges a risk, in five levels: Info, No signs of danger, Needs a look, High risk, Could not be checked.
- Each level has its own icon, label, edge and colour, and a soft light behind the card.
- Tools return a level and their reasons. The rules are written down per tool and tested.
- A preview page with the five levels, for the owner to approve before any tool changes.

## Capabilities

### New Capabilities

- `verdicts`: the levels, how they are shown, and which tool gives which level.

### Modified Capabilities

None.

## Impact

A new component with its own CSS and no library. After approval: the pages of the tools listed in the design.
