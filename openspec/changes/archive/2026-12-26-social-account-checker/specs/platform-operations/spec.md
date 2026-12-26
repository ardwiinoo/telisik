## MODIFIED Requirements

### Requirement: Security headers
Every page SHALL be sent with a Content-Security-Policy that limits scripts to the site itself, limits connections to the site itself and the Pwned Passwords API, limits videos to the site itself and files chosen by the user, limits frames to www.tiktok.com, and forbids embedding in other sites. WebAssembly MUST only be allowed for the text recognition worker, not for pages.

#### Scenario: Inspecting headers
- **WHEN** the home page is requested
- **THEN** the response has a Content-Security-Policy with `default-src 'self'` and `frame-ancestors 'none'`

#### Scenario: Connecting to another host
- **WHEN** a script on a page tries to connect to a host other than the site and the Pwned Passwords API
- **THEN** the browser blocks the connection

#### Scenario: WebAssembly
- **WHEN** a page is requested
- **THEN** its policy does not allow WebAssembly, while the policy of the files under `/ocr/` does

#### Scenario: Script of a third party
- **WHEN** a page tries to load a script from TikTok
- **THEN** the browser blocks it
