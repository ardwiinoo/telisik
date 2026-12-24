# ip-info Specification

## Purpose

Shows what is publicly visible on an IP address: open ports, host names and known weaknesses.

## Requirements

### Requirement: Show what is known about an address
The system SHALL show open ports, host names, detected software, tags and known vulnerabilities of a public IPv4 or IPv6 address, and state that the data can be up to a week old and that vulnerabilities are guessed from software versions.

#### Scenario: Known address
- **WHEN** a user checks `1.1.1.1`
- **THEN** its ports and host names are shown, each group with a way to copy it

#### Scenario: Unknown address
- **WHEN** the service has no information about the address
- **THEN** the page says that no open ports were seen, and that this does not prove there are none

### Requirement: Private addresses are explained
The system SHALL refuse private and reserved addresses without contacting the service, and explain why.

#### Scenario: Private address
- **WHEN** a user checks `192.168.1.1`
- **THEN** the page says the address exists only inside a local network
