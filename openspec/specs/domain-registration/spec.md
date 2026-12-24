# domain-registration Specification

## Purpose

Tells how old a domain is and which names can still be registered.

## Requirements

### Requirement: Age of a domain
The system SHALL show how long ago a domain was registered and when it expires, according to its registry, and warn when it is younger than 90 days. A registry that does not publish the date MUST NOT be shown as a new domain.

#### Scenario: New domain
- **WHEN** a domain was registered 12 days ago
- **THEN** the page shows 12 days and warns that scam sites often use new domains

#### Scenario: Date not published
- **WHEN** the registry answers without a registration date
- **THEN** the page says that the age is unknown

### Requirement: Availability of a name
The system SHALL check whether a domain is registered. For a name without an ending it SHALL check a fixed set of common endings. A name counts as free only when its registry says it is not registered.

#### Scenario: Name without ending
- **WHEN** a user enters `tokobudi`
- **THEN** the page lists `tokobudi.com`, `tokobudi.id` and the other endings, each as taken, free or unknown

#### Scenario: Registry does not answer
- **WHEN** a registry times out, or has no public lookup, and the name is not in DNS
- **THEN** the page says unknown, not free

#### Scenario: Limits stated
- **WHEN** results are shown
- **THEN** the page says that a free name can still be reserved or sold at a higher price
