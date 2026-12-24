# email-records Specification

## Purpose

Checks and writes the DNS records that protect email, and recognises throwaway addresses.

## Requirements

### Requirement: Check DKIM keys
The system SHALL look up the DKIM key of a domain for a given selector, or try a list of common selectors when none is given, and show the type and length of each key. It MUST NOT conclude that a domain has no DKIM when only common selectors were tried.

#### Scenario: Weak key
- **WHEN** the key is RSA with 1024 bits
- **THEN** the page advises 2048 bits

#### Scenario: Revoked key
- **WHEN** the record has an empty `p=`
- **THEN** the page says that the key was withdrawn

#### Scenario: Nothing found without a selector
- **WHEN** none of the common selectors exists
- **THEN** the page says that this proves nothing and explains where to find the selector in an email

### Requirement: Check BIMI
The system SHALL read the BIMI record of a domain or its registered parent, check the logo file and the DMARC policy it depends on, and say what stops the logo from being shown.

#### Scenario: Policy too weak
- **WHEN** a domain has a BIMI record and a DMARC policy of `none`
- **THEN** the page says that mail apps will not show the logo until the policy is quarantine or reject

#### Scenario: No certificate
- **WHEN** the record has no `a=` location
- **THEN** the page says that some mail apps, such as Gmail, require a certificate

### Requirement: Generate an SPF record
The system SHALL build an SPF record in the browser from chosen mail providers, IP addresses and other domains. Invalid addresses MUST be named instead of ending up in the record. It SHALL warn when the record alone needs more than 10 lookups.

#### Scenario: Building
- **WHEN** a user chooses Google Workspace and enters `203.0.113.5`
- **THEN** the record is `v=spf1 ip4:203.0.113.5 include:_spf.google.com ~all`

### Requirement: Generate a DMARC record
The system SHALL build a DMARC record in the browser that follows RFC 9989, with the name to publish it under, and leave out settings that equal the default.

#### Scenario: Test mode
- **WHEN** a user chooses reject and turns on test mode
- **THEN** the record contains `p=reject` and `t=y`, and the page says that receivers then treat it as quarantine

### Requirement: Recognise disposable addresses
The system SHALL tell in the browser whether an email address or domain belongs to a known disposable email service, without sending it anywhere, and show the date of its list. An address that is not in the list MUST NOT be called safe.

#### Scenario: Known service
- **WHEN** a user enters `budi@mailinator.com` or an address at a subdomain of it
- **THEN** the page says that it is a disposable address

#### Scenario: Unknown service
- **WHEN** the domain is not in the list
- **THEN** the page says that it is not in the list, and that new services appear every day
