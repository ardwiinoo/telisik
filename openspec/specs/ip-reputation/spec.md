# ip-reputation Specification

## Purpose

Shows whether an IP address was reported for abuse, such as attacks or spam.

## Requirements

### Requirement: Show abuse reports
The system SHALL show the abuse score, number of reports and reporters in the last 90 days, time of the last report, provider, usage type and country of a public IP address, and explain what the score means.

#### Scenario: Reported address
- **WHEN** an address has a score of 80 from 120 reports
- **THEN** the page shows both and says the address is likely used for abuse

#### Scenario: No reports
- **WHEN** an address has no reports
- **THEN** the page says so and that this does not prove it is safe

### Requirement: Daily quota is explained
When the service's daily quota is used up, the system SHALL say so and when to try again.

#### Scenario: Quota used up
- **WHEN** the service answers 429
- **THEN** the page says the shared daily quota is used up and resets at midnight UTC
