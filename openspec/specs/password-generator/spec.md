# password-generator Specification

## Purpose

Creates passwords that are hard to guess, using only the browser's secure random source.

## Requirements

### Requirement: Generate a random password
The system SHALL generate passwords of 8 to 64 characters, 20 by default, from the chosen sets of lowercase, uppercase, digits and symbols, using a cryptographically secure random source without bias towards any character.

#### Scenario: Opening the page
- **WHEN** a user opens the page
- **THEN** a 20 character password using all four sets is shown

#### Scenario: Every chosen set is present
- **WHEN** a password is generated with several sets chosen
- **THEN** it contains at least one character from each chosen set and none from the others

#### Scenario: Last remaining set
- **WHEN** only one set is chosen
- **THEN** it cannot be turned off

### Requirement: Avoid lookalike characters
The system SHALL offer to leave out characters that are easily confused, such as `l`, `1`, `I`, `O` and `0`.

#### Scenario: Lookalikes left out
- **WHEN** the option is on
- **THEN** generated passwords contain none of those characters

### Requirement: Copy and regenerate
The system SHALL provide buttons to copy the password and generate another, and show its approximate strength in bits.

#### Scenario: Generating another
- **WHEN** a user presses generate
- **THEN** a different password with the same settings is shown and announced to screen readers
