# email-auth-checker Specification

## Purpose

Shows whether criminals can easily send email in the name of a domain.

## Requirements

### Requirement: Check SPF, DMARC and mail servers
The system SHALL read the SPF record, the DMARC record and the mail servers of a domain, explain what each means, and conclude whether forged mail is rejected, marked, or let through.

#### Scenario: Enforced policy
- **WHEN** the DMARC policy is `reject` or `quarantine` for all mail
- **THEN** the conclusion says that forged mail is rejected or marked as spam

#### Scenario: Monitoring only
- **WHEN** the DMARC policy is `none`
- **THEN** the conclusion says that forged mail can still arrive

#### Scenario: No DMARC
- **WHEN** neither the domain nor its registered parent has a DMARC record
- **THEN** the conclusion says that forged mail can still arrive and how to start

### Requirement: Point out mistakes in records
The system SHALL point out several SPF records, `+all`, `?all` or a missing `all`, more than 10 DNS lookups, several DMARC records, a missing policy and a policy for only part of the mail.

#### Scenario: Two SPF records
- **WHEN** a domain has two records that start with `v=spf1`
- **THEN** the page says SPF is invalid because only one is allowed

#### Scenario: Too many lookups
- **WHEN** the SPF record and those it includes need 12 DNS lookups
- **THEN** the page says the limit of 10 is exceeded and that receivers may ignore the record

### Requirement: Inherited policy
For a subdomain without its own DMARC record, the system SHALL use the record of the registered domain, including its subdomain policy, and say so.

#### Scenario: Subdomain
- **WHEN** `mail.example.com` has no record and `example.com` has `p=none; sp=reject`
- **THEN** the policy shown is `reject`, inherited from `example.com`

### Requirement: Limits of the check are stated
The page SHALL state that DKIM is not checked here because it needs a selector, and link to the DKIM Checker. If a record cannot be fetched, the page MUST say so instead of reporting it as missing.

#### Scenario: Lookup fails
- **WHEN** the DMARC lookup fails
- **THEN** the page says it could not be checked and gives no conclusion

### Requirement: Test mode
The system SHALL treat a DMARC record with `t=y` as one level weaker than its policy, as RFC 9989 describes, and point it out.

#### Scenario: Reject in test mode
- **WHEN** the record is `v=DMARC1; p=reject; t=y`
- **THEN** the conclusion says that forged mail is marked as spam, and that test mode is on
