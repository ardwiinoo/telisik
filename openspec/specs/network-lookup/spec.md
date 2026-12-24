# network-lookup Specification

## Purpose

Answers questions about IP addresses, networks and network hardware.

## Requirements

### Requirement: Own address
The system SHALL show the public IP address of the visitor without asking a third party, storing it or logging it.

#### Scenario: Opening the page
- **WHEN** a visitor opens My IP
- **THEN** the address appears without further input, with links to look up more about it

### Requirement: Network of an address
The system SHALL show the network (AS number, name, prefix, registry and country of registration) of an IP address, and the announced prefixes of an AS number. It MUST state that the country is where the network is registered.

#### Scenario: Prefixes not available
- **WHEN** the service for prefixes does not answer
- **THEN** the name of the network is still shown, and the prefixes as not available

#### Scenario: Address that is not in use
- **WHEN** no network announces the address
- **THEN** the page says so

### Requirement: Email blocklists
The system SHALL check an IPv4 address against several email blocklists. A list that does not recognise its own test address MUST be shown as "could not be checked".

#### Scenario: Listed
- **WHEN** at least one list has the address
- **THEN** the page names the list and where to ask for removal

#### Scenario: List is gone
- **WHEN** a list no longer answers its test address
- **THEN** it does not count as "not listed"

### Requirement: Maker of a device
The system SHALL name the maker behind a MAC address from the registry of IEEE, and recognise random and group addresses. The browser MUST NOT send more than the first nine digits.

#### Scenario: Random address
- **WHEN** the address is marked as locally assigned
- **THEN** the page says that it was made up by the device and names no maker
