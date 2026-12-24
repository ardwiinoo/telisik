# website-delivery Specification

## Purpose

Shows how a website answers a visit, and what its owner could improve.

## Requirements

### Requirement: Up or down
The system SHALL say whether a website answers Telisik's server, with the status and the time it took. A failed request MUST be repeated once before the site is called down. A refusal of the automated visit MUST NOT be called down.

#### Scenario: Site refuses the visit
- **WHEN** the site answers with status 403
- **THEN** the page says that the site is up but refused the visit

#### Scenario: Site does not answer
- **WHEN** both requests fail
- **THEN** the page says that the site is down for Telisik too, and why

### Requirement: Response time
The system SHALL measure three visits and show the median time for DNS, connecting, encryption, waiting and download, and rate the time to the first byte. It MUST state that the time depends on where it is measured.

#### Scenario: Slow server
- **WHEN** the first byte takes longer than 1.8 seconds
- **THEN** the result is called slow, and the longest part is named

### Requirement: Response headers
The system SHALL list every response header of a page and explain the ones it knows, without guessing about others.

#### Scenario: Unknown header
- **WHEN** a header is not in the list of explanations
- **THEN** it is shown without one

### Requirement: Redirects
The system SHALL show every step from the entered address to the last one with its status. For a home page it SHALL also check that the forms with and without `www` and with `http` and `https` end at the same address.

#### Scenario: Forms end in different places
- **WHEN** `http://example.com` ends somewhere else than `https://www.example.com`
- **THEN** the page points it out

#### Scenario: Endless redirects
- **WHEN** a site keeps redirecting
- **THEN** the steps so far are shown and the loop is named

### Requirement: Cookies on the first visit
The system SHALL list the cookies that a site sets on the first visit, before any consent, with their lifetime, who can read them and the purpose of well-known ones. Values MUST NOT be shown. Cookies that browsers refuse SHALL be pointed out.

#### Scenario: Refused cookie
- **WHEN** a cookie has `SameSite=None` without `Secure`
- **THEN** the page says that browsers refuse it

### Requirement: HSTS
The system SHALL tell whether a domain makes browsers use HTTPS, for how long, whether it is in the preload list of browsers, and which conditions for that list are not met.

#### Scenario: Preload list cannot be asked
- **WHEN** the preload service does not answer
- **THEN** the header is still judged, and the list is shown as not checked

### Requirement: Compression
The system SHALL request a page without compression and with gzip, Brotli and Zstandard, and show the size of each and what is saved.

#### Scenario: No compression
- **WHEN** a page of 100 kB is always sent uncompressed
- **THEN** the page advises to turn compression on
