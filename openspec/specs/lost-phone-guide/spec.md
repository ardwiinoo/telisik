# lost-phone-guide Specification

## Purpose

Guides someone who has just lost a phone through securing their accounts and money in the right order.

## Requirements

### Requirement: Ordered steps
The system SHALL show the steps in order of urgency: lock the phone remotely, block the SIM, protect bank and e-wallet accounts, secure email and other accounts, then report it. Steps for locking SHALL match the chosen phone type, Android or iPhone.

#### Scenario: Choosing iPhone
- **WHEN** a user chooses iPhone
- **THEN** the lock step describes Apple's Find Devices and the other steps stay the same

### Requirement: Only confirmed contacts
Phone numbers and links SHALL come from the official site of the company concerned, and the page SHALL show when they were last checked. Contacts that cannot be confirmed MUST NOT be shown.

#### Scenario: Viewing contacts
- **WHEN** a user reads the SIM step
- **THEN** every number shown is from the operator's own site and the date checked is visible

### Requirement: Track progress
The system SHALL let users tick off steps and copy the remaining ones as text. Progress MUST NOT be saved, because the page may be open on a borrowed device.

#### Scenario: Copying what remains
- **WHEN** a user ticks two steps and copies the rest
- **THEN** the clipboard holds only the steps not ticked

#### Scenario: Reloading
- **WHEN** the page is reloaded
- **THEN** no step is ticked
