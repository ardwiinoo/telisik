# platform-operations Specification

## Purpose

Keeps Telisik releasable automatically, recoverable when a release fails, and running without leaking secrets or the data users check.

## Requirements

### Requirement: Health endpoint
The system SHALL provide `/api/health`, responding 200 when the app and database are ready and 503 when they are not. The response MUST NOT contain error details, versions or configuration.

#### Scenario: Healthy
- **WHEN** the database is reachable and `/api/health` is called
- **THEN** the response is 200 with the body `{"ok":true}`

#### Scenario: Database down
- **WHEN** the database does not answer within 2 seconds
- **THEN** the response is 503 with the body `{"ok":false}`

### Requirement: Database schema is prepared on start
The app SHALL apply pending migrations before serving requests, and MUST stop if a migration fails.

#### Scenario: Empty database
- **WHEN** the app first runs against an empty database
- **THEN** all tables are created and the app becomes healthy without manual steps

#### Scenario: Migration fails
- **WHEN** a migration fails
- **THEN** the app stops and is never reported healthy

### Requirement: Required configuration is checked on start
The app SHALL stop on start if required configuration is missing or invalid, with a message naming the variable. The message MUST NOT contain its value.

#### Scenario: Missing salt
- **WHEN** the app is started without `IP_HASH_SALT`
- **THEN** the app stops and the log names `IP_HASH_SALT`

### Requirement: Secrets are never published
The image, git repo and logs SHALL be free of secret values. The build MUST succeed without any runtime secret.

#### Scenario: Build without secrets
- **WHEN** the image is built without `DATABASE_URL` and `IP_HASH_SALT`
- **THEN** the build succeeds and the image contains neither value

### Requirement: Logs contain no user input
Application logs MUST NOT contain tool input, IP addresses or lookup results, including when an error occurs.

#### Scenario: Failed lookup
- **WHEN** a lookup of `secret-example.com` fails because the resolver is having problems
- **THEN** the log records the tool name and kind of failure without the text `secret-example.com`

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

### Requirement: Automatic release from main
A push to `main` SHALL run type checks and tests, build the image, and install it on the server. A new version that is not healthy MUST be replaced by the previous healthy version if there is one.

#### Scenario: Successful release
- **WHEN** a commit that passes all checks lands on `main`
- **THEN** that version runs at `https://telisik.ardwiinoo.my.id` without manual steps

#### Scenario: Checks fail
- **WHEN** type checks or tests fail
- **THEN** no new image is installed on the server

#### Scenario: New version is unhealthy
- **WHEN** the new version does not become healthy and a previous healthy version exists
- **THEN** the previous version runs again and the pipeline is marked failed

### Requirement: Missing API keys are stated
The app SHALL start without the API keys of third-party services, and name the missing variables in its startup log. A tool whose key is missing MUST say that it is not configured, before and after it is used, and MUST NOT show made-up results.

#### Scenario: Opening a tool without its key
- **WHEN** a user opens IP Reputation and `ABUSEIPDB_API_KEY` is not set
- **THEN** the page says "Not configured" and that the tool cannot give results yet

#### Scenario: Using it anyway
- **WHEN** a lookup is sent to that tool
- **THEN** the system responds with status 503 and the code `not_configured`

#### Scenario: Wrong key
- **WHEN** a third party rejects the key
- **THEN** the page says that Telisik's access to the service is not working, and the key appears in neither the response nor the log
