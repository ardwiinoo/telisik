# Spec Delta

## ADDED Requirements

### Requirement: Certificates are read under the same rules
The system SHALL apply the same address checks to a connection that only reads a certificate, connect to exactly the address that was checked, and send nothing after the handshake.

#### Scenario: Name that points inside
- **WHEN** a domain resolves to a private address
- **THEN** no connection is made
