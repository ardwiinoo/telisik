# url-scanner Specification

## Purpose

Opens a suspicious link in a remote browser, so users can see what it does without visiting it.

## Requirements

### Requirement: Scan a link remotely
The system SHALL submit a link to urlscan.io, show progress while it is scanned, then show the verdict, the final address, page title, server, IP address and country, with links to the screenshot and the full report.

#### Scenario: Scan finishes
- **WHEN** a user submits a link and the scan finishes
- **THEN** the verdict and page details are shown

#### Scenario: Scan takes too long
- **WHEN** the scan is not finished after 90 seconds
- **THEN** the page says it is still running and links to its report

### Requirement: Scans are never public
The system MUST submit every scan as unlisted, and SHALL tell users before they submit that urlscan.io and its paying customers can see the link, so links with private tokens should not be scanned.

#### Scenario: Submitting
- **WHEN** a link is submitted
- **THEN** the request asks for an unlisted scan

### Requirement: A clean verdict is not a guarantee
When no threat is found, the page MUST NOT call the link safe.

#### Scenario: No threat found
- **WHEN** the verdict is not malicious
- **THEN** the page says no threat was found and that new scam pages are often not recognised yet

### Requirement: Refusals are explained
When urlscan.io refuses a link, the system SHALL say that it was refused and why this can happen.

#### Scenario: Refused link
- **WHEN** urlscan.io refuses to scan the link
- **THEN** the page says it could not be scanned and suggests checking that the address exists
