# username-checker Specification

## Purpose

Shows on which sites an account with a given username exists, so people can find their own old accounts or check a name.

## Requirements

### Requirement: Results appear one by one
The system SHALL ask every site in its list whether an account with the given username exists, show each account as soon as it is found with a link, and show how many sites have been checked. The check SHALL stop when the user cancels or leaves.

#### Scenario: Progress
- **WHEN** 120 of the sites have answered
- **THEN** the page shows 120 and the total, and the accounts found so far

#### Scenario: Cancelling
- **WHEN** a user cancels or starts another check
- **THEN** no further sites are asked, and the accounts found so far stay visible after a cancel

### Requirement: Only certain answers count
The system SHALL report an account only when the site clearly shows one. A site that blocks the request, times out or answers in an unexpected way MUST be counted as "could not be checked" and named, not as "no account".

#### Scenario: Blocked site
- **WHEN** a site answers with a robot check
- **THEN** it is listed under sites that could not be checked

### Requirement: Only status and link
The system SHALL show nothing but the name of the site, its category and the link. It MUST NOT collect names, photos or other content of accounts, and MUST NOT ask adult or dating sites, or sites that reveal health, politics or sexual orientation.

#### Scenario: Result
- **WHEN** an account is found
- **THEN** only the site, its category and the address of the profile are shown and exported

### Requirement: Same name is not the same person
The page SHALL state next to the results that accounts with the same username can belong to different people.

#### Scenario: Accounts found
- **WHEN** at least one account is found
- **THEN** the warning is visible above the list

### Requirement: Protected against abuse
The system SHALL limit how many checks a visitor can start and how many run at the same time. A check that is answered from a recent result, or refused because the system is busy, MUST NOT count as a started check. Usernames MUST NOT be stored in readable form or logged.

#### Scenario: Too many checks
- **WHEN** a user starts an eleventh check within ten minutes
- **THEN** it is refused with the time to wait

#### Scenario: Recent result
- **WHEN** a user has started ten checks and asks for a username that was checked within the last hour
- **THEN** the recent result is shown

#### Scenario: Invalid username
- **WHEN** a user enters text with a slash, a space or another character that usernames cannot have
- **THEN** it is refused before any site is asked
