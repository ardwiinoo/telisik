## MODIFIED Requirements

### Requirement: Age of a domain
The system SHALL show how long ago a domain was registered and when it expires, according to its registry, and give a verdict: High risk under 30 days, Needs a look under a year, No signs of danger above that. A registry that does not publish the date MUST NOT be shown as a new domain.

#### Scenario: New domain
- **WHEN** a domain was registered 12 days ago
- **THEN** the page shows 12 days and the level is High risk, because scam sites often use new domains

#### Scenario: Date not published
- **WHEN** the registry answers without a registration date
- **THEN** the level is Could not be checked
