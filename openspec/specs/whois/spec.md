# whois Specification

## Purpose

Shows when and through whom a domain was registered, because very new domains are a common sign of fraud.

## Requirements

### Requirement: Show registration details
The system SHALL show the registrar, registration, expiry and last change dates, status, name servers and DNSSEC state of a domain, taken from its registry, together with the domain's age. Details that the registry does not give MUST be left out rather than guessed.

#### Scenario: Registered domain
- **WHEN** a user looks up `example.com`
- **THEN** its registrar, dates, age, status and name servers are shown

#### Scenario: New domain
- **WHEN** the domain was registered less than 90 days ago
- **THEN** the page points out that it is new and that this is common for scam sites, without calling it a scam

### Requirement: Subdomains lead to the registered domain
The system SHALL look up the registered part of a name and tell the user when that differs from the input.

#### Scenario: Subdomain
- **WHEN** a user looks up `www.shop.example.co.id`
- **THEN** `example.co.id` is looked up and named in the results

### Requirement: Missing answers are explained
The system SHALL distinguish a domain that is not registered, an ending whose registry offers no RDAP, and a registry that fails.

#### Scenario: Not registered
- **WHEN** the registry does not know the domain
- **THEN** the page says it is not registered

#### Scenario: Ending without RDAP
- **WHEN** a user looks up a `.io` domain
- **THEN** the page says this registry offers no RDAP and links to IANA's page for the ending

#### Scenario: Registry fails
- **WHEN** the registry is unreachable
- **THEN** the page says so and offers a retry
