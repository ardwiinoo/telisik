# rate-limiting Specification

## Purpose

Prevents Telisik's tools from being abused as a relay for bulk third-party requests, without storing users' original IP addresses.

## Requirements

### Requirement: Limit per IP and per tool
The system SHALL limit the number of requests from each IP address to each tool that runs on the server, counting each tool separately. The DNS Lookup limit is 30 lookups per minute. Tools that use a service with a daily quota SHALL be limited per hour: IP Reputation to 30, File Hash Checker to 10 and URL Scanner to 5 new scans.

#### Scenario: Within the limit
- **WHEN** one IP makes 30 DNS lookups within one minute
- **THEN** all of them are processed

#### Scenario: Over the limit
- **WHEN** the same IP sends a 31st lookup within that minute
- **THEN** the system responds with status 429 and a `Retry-After` header, and does not contact the third party

#### Scenario: Concurrent requests
- **WHEN** one IP sends 40 lookups at the same time
- **THEN** exactly 30 are processed and 10 are rejected

#### Scenario: Tool with a quota
- **WHEN** one IP submits a sixth new scan to URL Scanner within an hour
- **THEN** the system responds with status 429 and does not contact urlscan.io

### Requirement: Limit message states the wait
When the limit is reached, the tool page SHALL tell the user how long remains until they can try again, in seconds, or in minutes when it is 2 minutes or more.

#### Scenario: User hits the limit
- **WHEN** the server responds with 429 and a wait of 20 seconds
- **THEN** the page says the limit was reached and to try again in 20 seconds

#### Scenario: Long wait
- **WHEN** the wait is 1,800 seconds
- **THEN** the page says to try again in 30 minutes

### Requirement: Original IP is not stored
The system MUST store IP addresses only as a hash keyed with a secret, and SHALL delete expired limit records within one hour of their expiry while the app is running.

#### Scenario: Inspecting stored data
- **WHEN** limit records are read directly from the database
- **THEN** they contain no original IP address and no lookup input

#### Scenario: Cleanup
- **WHEN** a record expired more than one hour ago
- **THEN** it is no longer in the database

### Requirement: Users cannot spoof their IP address
The system SHALL determine the user's IP from the trusted reverse proxy and MUST NOT trust header values sent directly by the user.

#### Scenario: Forged header
- **WHEN** a user sends a different `X-Forwarded-For` on each request to the production site
- **THEN** every request still counts against that user's real IP

### Requirement: Failing to count means rejecting
If limit records cannot be read or written, the system SHALL reject the request with status 503 and a message to try again.

#### Scenario: Database down
- **WHEN** the database is unreachable when a lookup is sent
- **THEN** the system responds with 503 and does not contact the third party
