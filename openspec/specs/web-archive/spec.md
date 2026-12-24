# web-archive Specification

## Purpose

Finds older copies of a web page, to see what it used to say or whether it existed at all.

## Requirements

### Requirement: Show archived copies
The system SHALL show the first and the latest copy of a page in the Wayback Machine and one copy for each year, each with its date and a link to open it.

#### Scenario: Archived page
- **WHEN** a user looks up a page with copies since 2019
- **THEN** the first and latest copies and one per year are shown, newest first

#### Scenario: Never archived
- **WHEN** the page has no copies
- **THEN** the page says so and links to where a copy can be saved

### Requirement: Partial answers are shown
When some lookups fail, the system SHALL show those that succeeded and say what is missing. When all fail, it MUST say that the service has problems, not that the page was never archived.

#### Scenario: Yearly list too slow
- **WHEN** the first and latest copies are found but the yearly list times out
- **THEN** the two copies are shown with a note that the yearly list could not be loaded
