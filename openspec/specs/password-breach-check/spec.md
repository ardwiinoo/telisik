# password-breach-check Specification

## Purpose

Tells users whether a password has appeared in known data breaches without revealing the password to anyone.

## Requirements

### Requirement: Check without revealing the password
The system SHALL hash the password in the browser and send only the first 5 characters of the hash to Pwned Passwords, with response padding requested. The password and the full hash MUST NOT leave the browser.

#### Scenario: Checking a password
- **WHEN** a user checks `password`
- **THEN** the only outside request is for the range `5BAA6` and contains neither the password nor the rest of its hash

### Requirement: Explain the result
The system SHALL state how many times the password was seen in breaches, or that it was not found. Not found MUST NOT be described as proof that a password is strong.

#### Scenario: Breached password
- **WHEN** the service lists the password's hash with a count above zero
- **THEN** the count is shown with advice to stop using that password everywhere

#### Scenario: Not found
- **WHEN** the hash is absent or listed with a count of zero
- **THEN** the page says it was not found and that this does not make it a strong password

### Requirement: Service failure is explained
If Pwned Passwords cannot be reached or takes longer than 10 seconds, the system SHALL say so and offer a retry. It MUST NOT show a "not found" result.

#### Scenario: Service down
- **WHEN** the request fails
- **THEN** the page says the check could not be completed and offers a retry button

### Requirement: Password input is protected
The password field SHALL be hidden by default with a button to show it, and changing the password MUST clear the previous result.

#### Scenario: Editing after a check
- **WHEN** a user changes the password after seeing a result
- **THEN** the old result disappears
