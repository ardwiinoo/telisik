# developer-tools Specification

## Purpose

Gives developers everyday formatting, conversion and explanation tools that keep their data in the browser.

## Requirements

### Requirement: Format JSON without changing it
The system SHALL indent or minify JSON, keeping the digits of numbers, the order of keys and repeated keys. Broken JSON SHALL be explained with its line and column.

#### Scenario: Long number
- **WHEN** `{"id":12345678901234567890}` is formatted
- **THEN** the number keeps all its digits

#### Scenario: Trailing comma
- **WHEN** the input is `[1,]`
- **THEN** the page names line 1, column 4

### Requirement: Format XML
The system SHALL indent or minify XML without changing the text inside elements, and explain tags that do not match with their line. It MUST NOT load anything the XML refers to.

#### Scenario: Text with markup in it
- **WHEN** an element contains both text and elements
- **THEN** its content stays exactly as it was

### Requirement: Format SQL
The system SHALL format SQL in the standard, PostgreSQL, MySQL, SQLite, SQL Server and Oracle dialects. It MUST NOT run the SQL.

#### Scenario: SQL that cannot be read
- **WHEN** the SQL does not fit the chosen dialect
- **THEN** the page says where, and suggests another dialect

### Requirement: Convert YAML and JSON
The system SHALL convert YAML to JSON and back, and tidy YAML while keeping comments. Several documents in one text SHALL become a JSON list.

#### Scenario: Alias bomb
- **WHEN** a short YAML text expands to an enormous one through aliases
- **THEN** it is refused with an explanation

### Requirement: Convert JSON to CSV
The system SHALL turn a list of JSON objects into CSV with a header, separated by commas, semicolons or tabs. Nested objects SHALL become columns such as `address.city`. It SHALL warn about cells that a spreadsheet would run as a formula.

#### Scenario: Different fields
- **WHEN** the objects do not have the same fields
- **THEN** every field gets a column, and missing values are empty

### Requirement: Test regular expressions
The system SHALL list the matches of a JavaScript regular expression with their position and groups. A pattern that takes longer than 2 seconds SHALL be stopped with an explanation, and the page MUST stay usable meanwhile.

#### Scenario: Runaway pattern
- **WHEN** the pattern `(a+)+$` runs on a long row of `a` followed by `!`
- **THEN** it is stopped, and the page explains why

### Requirement: Compare texts
The system SHALL show which lines were added and removed between two texts, exactly or ignoring differences in spaces. Added and removed lines MUST be told apart by more than colour.

#### Scenario: Equal texts
- **WHEN** both texts are the same
- **THEN** the page says so

### Requirement: Generate and read UUIDs
The system SHALL generate 1 to 100 random (version 4) or time-ordered (version 7) UUIDs from a secure random source, and show the version of a given UUID and the time it holds, if any.

#### Scenario: Reading version 7
- **WHEN** a version 7 UUID is entered
- **THEN** its version and creation time are shown

### Requirement: Convert timestamps
The system SHALL convert between Unix time in seconds, milliseconds, microseconds or nanoseconds and dates, shown in UTC, Jakarta time and the time zone of the device. It SHALL state which unit it assumed, and refuse dates that do not exist or can be read in two ways.

#### Scenario: Milliseconds
- **WHEN** the input is `1766534400000`
- **THEN** it is read as milliseconds, and the date in UTC is shown

#### Scenario: Ambiguous date
- **WHEN** the input is `04/05/2026`
- **THEN** the page asks for the form 2026-05-04

### Requirement: Explain cron schedules
The system SHALL describe a cron schedule of five fields in words and list its next five runs, in the time zone of the device or in UTC. A wrong field SHALL be named.

#### Scenario: Working days
- **WHEN** the input is `30 8 * * 1-5`
- **THEN** the page describes 08:30 on Monday to Friday, with the next five runs

#### Scenario: A schedule that never runs
- **WHEN** the input is `0 0 30 2 *`
- **THEN** the page says that it never runs

### Requirement: Read user agents
The system SHALL show the browser, engine, operating system and kind of device that a user agent claims, or that it belongs to a bot, and point out what it cannot tell.

#### Scenario: Windows
- **WHEN** a user agent says `Windows NT 10.0`
- **THEN** the page shows Windows 10 or 11

### Requirement: Calculate file permissions
The system SHALL convert Unix permissions between octal, symbolic and tick boxes, show the `chmod` command, and warn when everyone may write.

#### Scenario: Octal input
- **WHEN** a user enters `755`
- **THEN** `rwxr-xr-x` is shown and the matching boxes are ticked
