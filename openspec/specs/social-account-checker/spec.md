# social-account-checker Specification

## Purpose

Shows on which social platforms a username is in use and lets people look at the public profile, so they can judge an account that contacted them.

## Requirements

### Requirement: Username is checked first
The system SHALL accept a username with or without a leading "@" and refuse anything a username cannot hold, before any site is asked.

#### Scenario: With "@"
- **WHEN** a user enters `@budi_santoso`
- **THEN** `budi_santoso` is checked

#### Scenario: Not a username
- **WHEN** a user enters text with a space or a slash
- **THEN** the page explains what a username looks like, and no request is made

### Requirement: Where the username is in use
The system SHALL show the social platforms where the username has a public page as soon as each is found, by the same rules for certain answers as `username-checker`. Platforms that could not be checked MUST be named as such.

#### Scenario: Blocked platform
- **WHEN** a platform answers with a robot check
- **THEN** it is listed as "could not be checked", not as "no account"

### Requirement: TikTok profile
The system SHALL show the official creator profile embed of TikTok in its own tab. Nothing SHALL be loaded from TikTok in the browser before the user has pressed Check and opened that tab. Third-party scripts MUST NOT run in the page itself.

#### Scenario: Before the check
- **WHEN** the page is opened, or a username is typed but not checked
- **THEN** the browser makes no request to TikTok

#### Scenario: Profile can be embedded
- **WHEN** the user presses Check and opens the TikTok tab
- **THEN** the profile appears as TikTok shows it

#### Scenario: Profile cannot be shown
- **WHEN** TikTok refuses, is down, is blocked in the browser or does not answer in time
- **THEN** the tab says "Cannot be shown", explains that this does not mean the account does not exist, and links to the profile

### Requirement: Instagram and Facebook profiles
The system SHALL offer a button that opens the profile on Instagram and on Facebook in a new tab, and state that Telisik cannot show the profile itself.

#### Scenario: Opening Instagram
- **WHEN** a user opens the Instagram tab and presses "Open profile"
- **THEN** the address of that username opens on Instagram

### Requirement: Accounts are not combined
The page SHALL warn with every result that the same username does not mean the same person. The system MUST NOT combine names, photos or other content of accounts into one overview.

#### Scenario: Several accounts
- **WHEN** a username is found on several platforms
- **THEN** the warning is visible and only the platform, its category and the link are listed

### Requirement: Nothing is kept
The system MUST NOT store the username, the results or a search history, and MUST NOT put the username in the page address.

#### Scenario: Coming from the home page
- **WHEN** a user chooses this tool for a username typed on the home page
- **THEN** the username is filled in, disappears from the address and is not checked until the user presses Check

#### Scenario: Same username again
- **WHEN** the same username is checked twice
- **THEN** the platforms are asked again

### Requirement: Protected against abuse
The system SHALL limit how many checks a visitor can start and how many run at the same time.

#### Scenario: Too many checks
- **WHEN** a visitor starts more checks than allowed within ten minutes
- **THEN** the check is refused with the time to wait
