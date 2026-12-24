# safe-fetch Specification

## Purpose

Lets the server open an address that came from a user without exposing the internal network or being used to attack others.

## Requirements

### Requirement: Only public web addresses are opened
The system SHALL open user-supplied addresses only over `http` or `https`, on port 80 or 443, and only when every IP address of the host is public. The address that was checked MUST be the one connected to.

#### Scenario: Address of an internal service
- **WHEN** the address is `http://localhost`, `http://127.0.0.1`, `http://10.0.0.5`, `http://169.254.169.254`, `http://[::1]` or `http://2130706433`
- **THEN** it is refused without a connection being made

#### Scenario: Public name with a private address
- **WHEN** a domain name resolves to a private address, alone or together with public ones
- **THEN** it is refused without a connection being made

#### Scenario: Other schemes and ports
- **WHEN** the address is `file:///etc/passwd`, `ftp://example.com` or `http://example.com:5432`
- **THEN** it is refused without a connection being made

### Requirement: Redirects are checked like the first address
The system SHALL apply the same checks to every redirect and follow at most 10 of them.

#### Scenario: Redirect to a private address
- **WHEN** a public website redirects to `http://127.0.0.1/admin`
- **THEN** the redirect is refused and the internal address is never contacted

#### Scenario: Endless redirects
- **WHEN** a website keeps redirecting
- **THEN** the system stops after 10 redirects and says so

### Requirement: Time and size are limited
The system SHALL stop when the whole chain takes longer than its time limit, and MUST NOT read more than its size limit, counted after decompression.

#### Scenario: Slow website
- **WHEN** a website keeps the connection open without finishing its answer
- **THEN** the request ends at the time limit with a message that the site took too long

#### Scenario: Compressed bomb
- **WHEN** a small compressed answer expands beyond the size limit
- **THEN** reading stops at the limit

### Requirement: Credentials are not passed on
The system MUST NOT send user names or passwords contained in an address, nor cookies received from a website.

#### Scenario: Address with a user name
- **WHEN** the address is `http://bank.example@evil.example/`
- **THEN** `evil.example` is opened without an `Authorization` header

### Requirement: Certificates are read under the same rules
The system SHALL apply the same address checks to a connection that only reads a certificate, connect to exactly the address that was checked, and send nothing after the handshake.

#### Scenario: Name that points inside
- **WHEN** a domain resolves to a private address
- **THEN** no connection is made
