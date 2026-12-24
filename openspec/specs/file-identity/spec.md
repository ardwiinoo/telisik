# file-identity Specification

## Purpose

Tells what a file really is and whether two copies are the same.

## Requirements

### Requirement: Checksums of a file
The system SHALL compute the MD5, SHA-1, SHA-256, SHA-384 and SHA-512 of a file of up to 256 MB in the browser, without freezing the page, and compare them with an expected value if one is given.

#### Scenario: Matching value
- **WHEN** a user pastes the value from a download page
- **THEN** the page says which hash matches

#### Scenario: Different value
- **WHEN** no hash matches
- **THEN** the page warns that the file is not the one that value belongs to

### Requirement: Real type of a file
The system SHALL recognise the type of a file by its content in the browser, and warn when its name suggests another type.

#### Scenario: App with the name of a document
- **WHEN** an Android app is named `invitation.pdf`
- **THEN** the page warns that it is an app and not a PDF

#### Scenario: Two endings
- **WHEN** a file is named `photo.jpg.exe`
- **THEN** the page points out that the last ending counts

#### Scenario: Unknown content
- **WHEN** the content matches no known type
- **THEN** the page says so and shows the first bytes
