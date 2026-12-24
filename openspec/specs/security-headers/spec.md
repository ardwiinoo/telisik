# security-headers Specification

## Purpose

Shows which browser protections a website turns on and what to do about the missing ones.

## Requirements

### Requirement: Check the protections
The system SHALL open a website through `safe-fetch` and rate each of these as good, weak or missing, with the value found and advice: HTTPS, Strict-Transport-Security, Content-Security-Policy, protection against embedding, X-Content-Type-Options, Referrer-Policy and Permissions-Policy.

#### Scenario: Protected website
- **WHEN** a website sends all of them with strong values
- **THEN** each is rated good and shows its value

#### Scenario: Weak values
- **WHEN** Strict-Transport-Security lasts less than 180 days, or the Content-Security-Policy allows `unsafe-inline` scripts without a nonce or hash
- **THEN** that protection is rated weak with the reason

#### Scenario: Embedding
- **WHEN** a website sends `frame-ancestors` in its policy but no X-Frame-Options
- **THEN** protection against embedding is rated good

### Requirement: Check cookies without showing them
The system SHALL list cookies set by the page that lack `Secure`, `HttpOnly` or `SameSite`, by name only. Cookie values MUST NOT be shown.

#### Scenario: Cookie without protection
- **WHEN** a page sets `session=abc123; Path=/`
- **THEN** the results name `session` and its missing attributes, and do not contain `abc123`

### Requirement: Say which page was checked
The results SHALL state the final address after redirects, and explain failures such as an unknown host, an invalid certificate or a site that took too long.

#### Scenario: Invalid certificate
- **WHEN** the website's certificate is not valid
- **THEN** the page says so
