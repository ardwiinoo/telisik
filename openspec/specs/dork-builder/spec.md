# dork-builder Specification

## Purpose

Helps users write precise search queries without memorising each engine's operators.

## Requirements

### Requirement: Build a query
The system SHALL build a query live from words, an exact phrase, excluded words, a site, a file type, words in the title, words in the address, and a date range.

#### Scenario: Combining fields
- **WHEN** a user enters the phrase `annual report`, the site `https://example.com/` and the file type `.pdf`
- **THEN** the query is `"annual report" site:example.com filetype:pdf`

#### Scenario: Nothing entered
- **WHEN** all fields are empty
- **THEN** no query is shown and it cannot be copied or opened

### Requirement: Respect engine differences
The system SHALL support Google and Bing, and leave out fields the chosen engine does not support while telling the user which ones were left out.

#### Scenario: Dates on Bing
- **WHEN** a user sets a date range and chooses Bing
- **THEN** the query has no date operator and the page says dates only work on Google

### Requirement: Copy or open the query
The system SHALL offer to copy the query or open it in the chosen engine in a new tab, and state that opening sends the query to that engine.

#### Scenario: Opening
- **WHEN** a user opens a query in Google
- **THEN** a new tab shows Google's results for exactly that query

### Requirement: Start from an example
The system SHALL offer example queries that fill in the fields.

#### Scenario: Using an example
- **WHEN** a user picks an example
- **THEN** the fields are filled and the query is shown
