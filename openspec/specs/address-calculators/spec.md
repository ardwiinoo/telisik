# address-calculators Specification

## Purpose

Works out subnets, ranges and IPv6 forms of addresses in the browser.

## Requirements

### Requirement: Subnet calculator
The system SHALL show the network, mask, first and last usable address and number of addresses for an IPv4 or IPv6 network, and split it into smaller ones on request.

#### Scenario: Point-to-point network
- **WHEN** a user enters a /31
- **THEN** both addresses count as usable

#### Scenario: Mask instead of prefix
- **WHEN** a user enters `10.0.0.5 255.255.255.0`
- **THEN** it is read as `10.0.0.0/24`

### Requirement: Ranges and CIDR
The system SHALL turn CIDR blocks into ranges, and a range into the fewest CIDR blocks that cover exactly that range.

#### Scenario: Uneven range
- **WHEN** a user enters `10.0.0.1 - 10.0.0.6`
- **THEN** the blocks are `10.0.0.1/32`, `10.0.0.2/31`, `10.0.0.4/31` and `10.0.0.6/32`

### Requirement: IPv6 forms of an IPv4 address
The system SHALL show the mapped, NAT64 and 6to4 forms of an IPv4 address, and find the IPv4 address inside such forms. It MUST state that these are not the IPv6 address of a website.

#### Scenario: Back to IPv4
- **WHEN** a user enters `::ffff:102:304`
- **THEN** the page shows `1.2.3.4`
