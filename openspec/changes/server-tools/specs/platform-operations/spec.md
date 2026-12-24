# Spec Delta

## ADDED Requirements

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
