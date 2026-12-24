# file-hash-checker Specification

## Purpose

Checks whether a file is known malware without the file leaving the user's device.

## Requirements

### Requirement: Only the fingerprint is sent
The system SHALL compute the SHA-256 of a chosen file in the browser and send only that. The file, its name and its size MUST NOT be sent.

#### Scenario: Choosing a file
- **WHEN** a user chooses a file
- **THEN** its SHA-256 is shown with a copy button, and the only thing sent is that hash

#### Scenario: File too large
- **WHEN** the file is larger than 256 MB
- **THEN** the page says so and explains how to paste a hash instead

### Requirement: Accept a pasted hash
The system SHALL accept MD5, SHA-1 and SHA-256 hashes and reject other input.

#### Scenario: Pasted hash
- **WHEN** a user pastes 64 hexadecimal characters
- **THEN** that hash is checked

### Requirement: Show what antivirus engines say
The system SHALL show how many engines flag the file, the suggested threat name, file type and date of the last analysis, with a link to the full report.

#### Scenario: Known malware
- **WHEN** 60 of 70 engines flag the file
- **THEN** the page warns not to open it and shows both numbers

#### Scenario: Nothing flagged
- **WHEN** no engine flags the file
- **THEN** the page says so and that new malware may not be recognised yet

#### Scenario: Unknown file
- **WHEN** the service does not know the hash
- **THEN** the page says the file has never been seen, which is neither good nor bad

### Requirement: The hash works without the service
When the service is not configured or fails, the page SHALL still show the hash of the chosen file.

#### Scenario: Not configured
- **WHEN** a file is chosen and VirusTotal is not configured
- **THEN** the hash is shown, together with the reason it could not be checked
