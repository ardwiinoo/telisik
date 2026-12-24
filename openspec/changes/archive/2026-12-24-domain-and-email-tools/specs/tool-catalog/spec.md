# Spec Delta

## ADDED Requirements

### Requirement: Short list of suggestions
The home page SHALL show at most six suggested tools at first, the most general ones first, and offer a button that shows the rest.

#### Scenario: Domain
- **WHEN** a user types `example.com`
- **THEN** six tools are shown, DNS Lookup first, with a button that names how many more there are

#### Scenario: Few suggestions
- **WHEN** a user types a username
- **THEN** all matching tools are shown and there is no button
