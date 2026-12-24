# lookalike-domains Specification

## Purpose

Shows which names resembling a domain are registered, so that companies and visitors notice imitations.

## Requirements

### Requirement: Find registered lookalikes
The system SHALL make variants of a domain and list those that have name servers, each with the kind of change and whether it can receive email.

#### Scenario: Typing mistakes
- **WHEN** a user checks `example.com`
- **THEN** registered variants are listed with how they differ, and the number of variants checked is stated

#### Scenario: Probably the same owner
- **WHEN** a variant uses the same name servers as the original
- **THEN** it is marked as probably belonging to the same owner

#### Scenario: Lookups that fail
- **WHEN** some variants cannot be looked up
- **THEN** their number is stated, and they are not counted as unregistered

### Requirement: Recognise imitations of well-known names
The system SHALL say when a domain resembles the name of a well-known organisation without being its official domain, and name the official one.

#### Scenario: Added word
- **WHEN** a user checks `klikbca-login.com`
- **THEN** the page warns that it resembles BCA and shows the official domain

#### Scenario: Official domain
- **WHEN** a user checks `bca.co.id` or `www.bca.co.id`
- **THEN** no such warning is shown
