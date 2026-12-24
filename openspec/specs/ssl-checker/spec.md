# ssl-checker Specification

## Purpose

Shows whether the certificate of a website is valid, for whom and for how long.

## Requirements

### Requirement: Read the certificate
The system SHALL show who a certificate was issued to and by, the names it covers, its dates and key, the chain and the protocol in use, also when the certificate is not valid.

#### Scenario: Expires soon
- **WHEN** a valid certificate ends within 14 days
- **THEN** the page warns with the number of days left

### Requirement: Name the reason
The system SHALL say in words why a certificate is not trusted, at least for expired, not yet valid, self-signed, wrong name and missing intermediate certificates.

#### Scenario: Wrong name
- **WHEN** the certificate does not cover the entered domain
- **THEN** the page says so and lists the names it does cover

#### Scenario: No secure connection
- **WHEN** nothing answers on port 443 or the protocol is too old
- **THEN** an error says so, instead of a result
