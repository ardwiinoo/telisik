# Spec Delta

## MODIFIED Requirements

### Requirement: Security headers
Every page SHALL be sent with a Content-Security-Policy that limits scripts to the site itself, limits connections to the site itself and the Pwned Passwords API, and forbids embedding in other sites.

#### Scenario: Inspecting headers
- **WHEN** the home page is requested
- **THEN** the response has a Content-Security-Policy with `default-src 'self'` and `frame-ancestors 'none'`

#### Scenario: Connecting to another host
- **WHEN** a script on a page tries to connect to a host other than the site and the Pwned Passwords API
- **THEN** the browser blocks the connection
