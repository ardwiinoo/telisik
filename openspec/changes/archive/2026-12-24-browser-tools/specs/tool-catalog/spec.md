# Spec Delta

## ADDED Requirements

### Requirement: Tool pages state where input is processed
Every available tool's page SHALL state whether its input is processed in the browser or on the server, and name the third-party service it uses if there is one.

#### Scenario: Browser tool without a service
- **WHEN** a user opens JWT Decoder
- **THEN** the page states that it runs in the browser and that nothing entered is sent

#### Scenario: Tool with a service
- **WHEN** a user opens DNS Lookup
- **THEN** the page states that the lookup runs on Telisik's server and uses Cloudflare DoH

### Requirement: Browser tools keep input in the browser
Tools that run in the browser MUST NOT send files, passwords, tokens or email content anywhere, and MUST NOT put them in the page address or keep them after the page is closed. The one exception is the partial password hash described in `password-breach-check`.

#### Scenario: Using a browser tool
- **WHEN** a user decodes a token, analyses email headers, opens a photo or generates a password
- **THEN** the browser makes no network request containing any of that data

#### Scenario: Form submitted before the page is ready
- **WHEN** a form on a browser tool is submitted before its script has loaded
- **THEN** the input does not appear in the page address
