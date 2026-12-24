# dns-lookup Specification

## Purpose

Shows the public DNS records of a domain so users can see where it points and who runs its DNS and email.

## Requirements

### Requirement: Look up DNS records
The system SHALL look up A, AAAA, CNAME, MX, NS, TXT, SOA and CAA records for the given domain and show them by type with their value and TTL.

#### Scenario: Domain with records
- **WHEN** a user looks up a domain that has A and MX records
- **THEN** the results show those records under their types, with value and TTL

#### Scenario: Type without records
- **WHEN** the domain exists but has no CAA record
- **THEN** the CAA group states that there are no records, not an error

#### Scenario: Domain does not exist in DNS
- **WHEN** the resolver answers that the domain does not exist
- **THEN** the system says the domain was not found and suggests checking the spelling

### Requirement: Input is normalised and validated
The system SHALL accept a domain name or URL, extract its hostname, and convert internationalised names to ASCII. Input that is not a valid domain name MUST be rejected before any third-party request is made.

#### Scenario: Input is a URL
- **WHEN** a user enters `https://Example.com/page`
- **THEN** the system looks up `example.com`

#### Scenario: Internationalised name
- **WHEN** a user enters `münchen.de`
- **THEN** the system looks up `xn--mnchen-3ya.de`

#### Scenario: Invalid input
- **WHEN** a user enters empty text, an IP address, `localhost`, or a name beyond the DNS length limits
- **THEN** the system rejects it with an explanation and a correct example, without contacting the resolver

### Requirement: Resolver failures are explained
If the resolver fails, takes too long, or limits requests, the system SHALL show a message naming the cause and the next step. Every lookup MUST finish within 10 seconds.

#### Scenario: Resolver unreachable
- **WHEN** every request to the resolver fails or times out
- **THEN** the system says the DNS service is having problems and offers a retry button

#### Scenario: Some types fail
- **WHEN** the A records are fetched but TXT fails
- **THEN** the A results are still shown and the TXT group is marked as failed

### Requirement: Results can be copied and exported
The system SHALL provide a copy button for each record and export all results as a JSON file containing the domain, lookup time, and every record.

#### Scenario: Copying one record
- **WHEN** a user presses the copy button on a record
- **THEN** that record's value is on the clipboard and the button shows it was copied

#### Scenario: JSON export
- **WHEN** a user presses export JSON after looking up `example.com`
- **THEN** the browser downloads valid JSON with the domain, lookup time, and every record shown

### Requirement: Page offers an example and shows progress
The DNS Lookup page SHALL provide an example input that can be run directly, and show a skeleton of the results while a lookup is running.

#### Scenario: Using the example
- **WHEN** a user picks the example input
- **THEN** the field is filled with it and the lookup runs

#### Scenario: Waiting for results
- **WHEN** a lookup is running
- **THEN** a result skeleton is visible and screen readers are told a lookup is in progress
