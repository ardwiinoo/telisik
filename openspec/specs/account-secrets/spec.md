# account-secrets Specification

## Purpose

Creates and checks secrets for accounts without them leaving the browser.

## Requirements

### Requirement: Generate a passphrase
The system SHALL draw words at random and evenly from an Indonesian or English list, and show the strength that follows from the number of words and the size of the list.

#### Scenario: Default
- **WHEN** the page opens
- **THEN** a passphrase of six words is shown with a copy button and its strength in bits

### Requirement: Estimate password strength
The system SHALL estimate in the browser how many guesses a password would take, name the weak parts it found, and give advice.

#### Scenario: Looks complex but is common
- **WHEN** a user enters `P@ssw0rd1`
- **THEN** it is rated as weak and the known word is named

#### Scenario: Indonesian words
- **WHEN** a user enters an Indonesian word with a year
- **THEN** both are recognised as easy to guess

### Requirement: One-time codes
The system SHALL compute time-based one-time codes from a key or an `otpauth://` address, following RFC 6238, with the time that is left.

#### Scenario: Test values of the standard
- **WHEN** the key and times of RFC 6238 are used
- **THEN** the codes are those of the standard

#### Scenario: Invalid key
- **WHEN** the key is not valid Base32
- **THEN** the page says what is wrong with it

### Requirement: Secrets are not kept
Passwords, passphrases and keys MUST NOT be sent, stored or put in the page address.

#### Scenario: Reload
- **WHEN** a user reloads the page
- **THEN** the secret is gone
