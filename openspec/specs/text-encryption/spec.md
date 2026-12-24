# text-encryption Specification

## Purpose

Lets people hash and check passwords and protect a text with a password, without trusting a server.

## Requirements

### Requirement: Hash and check passwords with bcrypt
The system SHALL hash a password with bcrypt at a cost of 4 to 14, 10 by default, and check a password against a hash. It SHALL warn when a password is longer than the 72 bytes bcrypt reads.

#### Scenario: Checking
- **WHEN** a password and the hash made from it are checked
- **THEN** the page says that they match

#### Scenario: Long password
- **WHEN** a password of 80 characters is hashed
- **THEN** the page warns that only the first 72 bytes count

### Requirement: Encrypt and decrypt text
The system SHALL encrypt text with AES-256-GCM using a key derived from a password, with a new salt and nonce every time, and decrypt it again. The page SHALL describe the format and say that a lost password cannot be recovered.

#### Scenario: Round trip
- **WHEN** a text is encrypted and then decrypted with the same password
- **THEN** the original text is shown

#### Scenario: Wrong password or changed text
- **WHEN** the password is wrong or the encrypted text was changed
- **THEN** nothing is decrypted, and the page names both possible causes
