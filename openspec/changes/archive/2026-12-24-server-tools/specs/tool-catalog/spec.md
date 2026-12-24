# Spec Delta

## MODIFIED Requirements

### Requirement: Suggestions carry the input to the tool
When a user picks a suggested tool, the system SHALL open that tool's page with the input filled in and run it immediately. URL Scanner MUST only fill in the input, because it shares the link with a third party and the user has to read that first. The input MUST NOT appear in the part of the address that is sent to the server.

#### Scenario: Picking DNS Lookup from the suggestions
- **WHEN** a user types `example.com` on the home page and picks DNS Lookup
- **THEN** the DNS Lookup page opens, its field contains `example.com`, and the lookup runs

#### Scenario: Picking URL Scanner from the suggestions
- **WHEN** a user picks URL Scanner for a link
- **THEN** the page opens with the link filled in and sends nothing until the user presses Scan
