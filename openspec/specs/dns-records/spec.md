# dns-records Specification

## Purpose

Answers one question about the DNS of a domain or IP address at a time, and explains the answer.

## Requirements

### Requirement: Explain one kind of record
The system SHALL offer a page each for MX, TXT, NS and CAA records that lists the records of a domain with their TTL and says in words what they mean. "No records", "domain does not exist" and "could not be fetched" MUST be told apart.

#### Scenario: Mail servers
- **WHEN** a domain has several MX records
- **THEN** they are listed in the order senders try them, with the mail provider when it is known

#### Scenario: Domain that takes no mail
- **WHEN** the only MX record is `0 .`
- **THEN** the page says that the domain takes no mail

#### Scenario: Purpose of a TXT record
- **WHEN** a TXT record starts with `v=spf1` or `google-site-verification=`
- **THEN** the page names what the record is for, and leaves records it does not know without a guess

#### Scenario: Name server that does not exist
- **WHEN** a listed name server has no address
- **THEN** the page points it out

#### Scenario: Inherited CAA record
- **WHEN** a subdomain has no CAA record but its parent does
- **THEN** the records of the parent are shown, and the page says where they come from

### Requirement: Reverse DNS
The system SHALL show the names that an IPv4 or IPv6 address points to, and check for each whether that name points back to the address. Private addresses MUST be refused.

#### Scenario: Confirmed name
- **WHEN** `8.8.8.8` points to `dns.google` and `dns.google` has the address `8.8.8.8`
- **THEN** the name is shown as confirmed

#### Scenario: Name that does not point back
- **WHEN** the name has other addresses
- **THEN** the page says that the name is not proof of who runs the address

### Requirement: Compare public resolvers
The system SHALL ask several public DNS services for the same record at the same time, show each answer with its TTL, and say whether they agree. It MUST state that different answers are normal for sites served from several places, and that a service that does not answer is not a disagreement.

#### Scenario: All agree
- **WHEN** every service that answers gives the same records, in any order
- **THEN** the page says that they agree

#### Scenario: Old answer
- **WHEN** one service still gives an older address
- **THEN** its answer is marked as different, with the longest time until the services ask again

#### Scenario: One service fails
- **WHEN** one of the services does not answer
- **THEN** the others are still compared, and that service is shown as not answering

### Requirement: Check DNSSEC
The system SHALL tell whether a registered domain is signed and valid, not signed, signed without a link from its registry, or broken, and list its keys and DS records. It SHALL point out outdated algorithms.

#### Scenario: Broken signature
- **WHEN** a validating resolver refuses the domain but answers when asked to skip validation
- **THEN** the page says that DNSSEC is broken and that many people cannot reach the domain

#### Scenario: Not signed
- **WHEN** the registry has no DS record and the domain has no keys
- **THEN** the page says that the domain is not signed, without calling it an error
