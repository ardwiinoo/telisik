# tech-detector Specification

## Purpose

Identifies the software a website is built with from what it sends to every visitor.

## Requirements

### Requirement: Identify software with evidence
The system SHALL open a page through `safe-fetch` and list the recognised software by category, with the version when it is stated and the evidence for each.

#### Scenario: WordPress behind nginx
- **WHEN** a page is served by `nginx/1.25.3` and names WordPress 6.8 as its generator
- **THEN** both are listed with their versions and where they were seen

### Requirement: Limits are stated
The page SHALL state that software which leaves no trace in the page cannot be seen. When nothing is recognised, it MUST NOT claim that the site uses no such software.

#### Scenario: Nothing recognised
- **WHEN** no signature matches
- **THEN** the page says nothing was recognised and that sites can hide this

### Requirement: The page's content is not kept
The system MUST NOT return or store the page's content beyond the evidence shown.

#### Scenario: Results
- **WHEN** results are returned
- **THEN** each piece of evidence is a short excerpt of at most 120 characters
