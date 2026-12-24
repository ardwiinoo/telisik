# service-status Specification

## Purpose

Tells users whether the third parties behind the tools work, so that they know when an error is not about their input.

## Requirements

### Requirement: Status of a service
The system SHALL give each third party one status from its last check: Up when it answered, Slow when it took more than 3 seconds or limited the requests, and Down when it failed or did not answer in time. Without a recent check the status MUST be "Not checked", never a guess.

#### Scenario: Slow answer
- **WHEN** a service answers correctly after 4 seconds
- **THEN** its status is Slow

#### Scenario: Rate limit
- **WHEN** a service refuses a request because there were too many
- **THEN** its status is Slow

#### Scenario: Failure
- **WHEN** a service answers with an error or not in time
- **THEN** its status is Down

#### Scenario: Old check
- **WHEN** the last regular check is more than 15 minutes old, or the last use of a service with a quota more than 24 hours
- **THEN** the status is "Not checked"

### Requirement: Regular checks
The system SHALL check services without a quota every five minutes with one small request about fixed public data. A check that fails SHALL be repeated once, except after a rate limit, before the service counts as down. A check that fails MUST NOT stop the others or affect the tools.

#### Scenario: One service is down
- **WHEN** crt.sh fails during a round of checks
- **THEN** crt.sh is Down and the other services get their own status

#### Scenario: Hiccup
- **WHEN** a check fails and the second try succeeds
- **THEN** the service is not Down

#### Scenario: Restart
- **WHEN** the app restarts within four minutes of a check
- **THEN** that service is not checked again until the next round

### Requirement: Services with a quota
The system MUST NOT spend quota on checks. The status of AbuseIPDB, urlscan.io and VirusTotal SHALL come from requests that users make. Only the outcome, the duration and the time are kept, never the input.

#### Scenario: A user checks a file
- **WHEN** VirusTotal answers a lookup
- **THEN** its status changes to Up and nothing about the lookup is kept with it

#### Scenario: Missing key
- **WHEN** Telisik has no key for a service
- **THEN** its status is "Not configured"

### Requirement: Status page
The system SHALL offer `/status`, reachable from every page, listing all services with status, response time, time of the check and the tools that depend on them. It SHALL refresh itself while it is visible. Status MUST be readable without colour.

#### Scenario: Opening the page
- **WHEN** a user opens `/status`
- **THEN** every service is listed with its status in words, those with problems first

#### Scenario: Status cannot be read
- **WHEN** the statuses cannot be loaded
- **THEN** the page says so and offers to try again

### Requirement: Status near the tools
The page of a tool SHALL show the status of the services it depends on, and the tool list SHALL mark tools whose service is down. A tool MUST stay usable whatever the status is.

#### Scenario: Service down
- **WHEN** a user opens Subdomain Finder while crt.sh is down
- **THEN** the page says that crt.sh is down and when that was checked, and the user can still search

#### Scenario: Tool without a service
- **WHEN** a user opens a tool without a third party
- **THEN** no status is shown
