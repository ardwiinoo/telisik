# scam-number-checker Specification

## Purpose

Helps people who got a message or call from an unknown Indonesian mobile number to judge the message and to find the official place to look up or report the number.

## Requirements

### Requirement: Number is checked and written in one form
The system SHALL accept an Indonesian mobile number in the usual ways of writing and show it with +62. It MUST refuse anything else with an explanation.

#### Scenario: Local form
- **WHEN** a user enters `0812-3456-7890`
- **THEN** the page shows `+62 812-3456-7890`

#### Scenario: Another country
- **WHEN** a user enters a number that starts with +60
- **THEN** the page explains that the tool reads Indonesian mobile numbers only, and that aduannomor.id also takes foreign ones

#### Scenario: Not a mobile number
- **WHEN** a user enters a landline number, a service number or too few digits
- **THEN** the page explains what a mobile number looks like

### Requirement: Message is optional and read in the browser
The system SHALL look for signs of a scam in the message by the same rules as Scam Chat Checker, and quote what each sign is based on. A link to an app file, a request for a code, a prize and pressure to transfer money MUST be recognised.

#### Scenario: Code asked
- **WHEN** the message asks for an OTP
- **THEN** the level is High risk and the sentence is quoted

#### Scenario: No signs
- **WHEN** no rule matches the message
- **THEN** the level is not "No signs of danger", and the page says that reports about the number were not checked

#### Scenario: No message
- **WHEN** a user enters only a number
- **THEN** the level is Info and the page says that nothing about the number was judged

### Requirement: Official sites
The system SHALL offer buttons to aduannomor.id, cekrekening.id and iasc.ojk.go.id and say what each is for. The number MUST NOT be sent to them by Telisik.

#### Scenario: Looking the number up
- **WHEN** a user presses the button for aduannomor.id
- **THEN** the site opens in a new tab without the number in its address

### Requirement: No report does not mean safe
The page SHALL state next to the buttons that a number without reports is not proven safe.

#### Scenario: Any result
- **WHEN** a number has been checked
- **THEN** the statement is visible

### Requirement: Owner stays unknown
The system MUST NOT show or look up the name, address or other identity of the owner of a number.

#### Scenario: Result
- **WHEN** a number has been checked
- **THEN** the page shows the number and nothing about a person

### Requirement: Nothing is kept
The system MUST NOT send, store or log the number or message, and MUST NOT put them in the page address.

#### Scenario: Checking
- **WHEN** a user checks a number and a message
- **THEN** the browser makes no request that contains them
