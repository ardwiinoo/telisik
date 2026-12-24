## Context

The owner drew the layout for desktop and phone. Baymard's research calls a sidebar that stays visible the usual pattern on wide screens, and warns that a horizontal bar suits few options. There are 12 categories, so the phone gets a row that scrolls, plus the search.

## Decisions

- **Links to sections instead of a filter.** Nothing disappears, the browser's own find keeps working, and it works before the script has loaded.
- **The section on screen** is the last one whose top has passed the upper third of the window. After a press the pressed one stays marked until the user scrolls, because the last sections are too short to reach that line.
- **One search** instead of two. The dialog uses the function that filtered the list, so Indonesian names keep working.
- **Icons in a file of their own**, which only the home page loads.
- **Recent tools keep names only**, never what was looked up.
