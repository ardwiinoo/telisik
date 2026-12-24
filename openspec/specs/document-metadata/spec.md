# document-metadata Specification

## Purpose

Shows the hidden details that documents carry, so that people know what they share.

## Requirements

### Requirement: Show PDF metadata
The system SHALL show in the browser the properties of a PDF, its dates, the programs that made it, attachments, scripts, and whether it was changed after it was first saved.

#### Scenario: Author name
- **WHEN** a PDF names its author
- **THEN** the page points out that it names a person

#### Scenario: Later changes
- **WHEN** a PDF has more than one saved revision
- **THEN** the page says that older content may still be inside

#### Scenario: Password
- **WHEN** a PDF needs a password to open
- **THEN** the page says that its details cannot be read without it

### Requirement: Show Office metadata
The system SHALL show in the browser the properties of Word, Excel, PowerPoint and OpenDocument files, and point out names, comments, tracked changes, hidden sheets and slides, and macros.

#### Scenario: Tracked changes
- **WHEN** a Word file has tracked changes
- **THEN** the page states how many there are and by whom

#### Scenario: Old file format
- **WHEN** a user chooses a `.doc` file
- **THEN** the page explains that only the newer formats can be read and how to convert it

#### Scenario: Unpacking limit
- **WHEN** a part of the file unpacks to more than the limit
- **THEN** it is not read, and the page stays responsive
