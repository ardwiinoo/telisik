# Spec Delta

## MODIFIED Requirements

### Requirement: Limits of the check are stated
The page SHALL state that DKIM is not checked here because it needs a selector, and link to the DKIM Checker. If a record cannot be fetched, the page MUST say so instead of reporting it as missing.

#### Scenario: Lookup fails
- **WHEN** the DMARC lookup fails
- **THEN** the page says it could not be checked and gives no conclusion

## ADDED Requirements

### Requirement: Test mode
The system SHALL treat a DMARC record with `t=y` as one level weaker than its policy, as RFC 9989 describes, and point it out.

#### Scenario: Reject in test mode
- **WHEN** the record is `v=DMARC1; p=reject; t=y`
- **THEN** the conclusion says that forged mail is marked as spam, and that test mode is on
