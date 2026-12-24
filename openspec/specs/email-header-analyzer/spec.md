# email-header-analyzer Specification

## Purpose

Helps users judge whether an email really came from its claimed sender by reading the headers their mail app hides.

## Requirements

### Requirement: Summarise the sender
The system SHALL read pasted raw headers, including folded lines and encoded words, and show From, Reply-To, Return-Path, Subject, Date and Message-ID when present.

#### Scenario: Encoded and folded headers
- **WHEN** the headers contain a subject encoded as `=?UTF-8?B?SGFsbw==?=` and a header folded over two lines
- **THEN** the subject is shown as `Halo` and the folded header as one value

#### Scenario: Not email headers
- **WHEN** the pasted text contains no recognisable header
- **THEN** the system explains how to find the original headers in a mail app

### Requirement: Show authentication results
The system SHALL show the SPF, DKIM and DMARC results from the topmost Authentication-Results header, and state which server reported them. A result that is missing MUST be shown as missing, not as failed or passed.

#### Scenario: DMARC failed
- **WHEN** the topmost header reports `dmarc=fail`
- **THEN** DMARC is shown as failed and listed as a warning sign

#### Scenario: Several headers
- **WHEN** a lower Authentication-Results header reports a pass and the topmost one a failure
- **THEN** the failure is shown, because lower headers can be written by the sender

### Requirement: Point out warning signs
The system SHALL list warning signs with an explanation: failed authentication, and Reply-To or Return-Path on a different domain than From. It MUST state that these are signs rather than proof, and that a clean result does not prove the email is safe.

#### Scenario: Reply-To on another domain
- **WHEN** From is `cs@bank.example` and Reply-To is `cs@other.example`
- **THEN** the difference is listed with an explanation

#### Scenario: Subdomain of the same domain
- **WHEN** From is `news@shop.example` and Return-Path is `bounce@mail.shop.example`
- **THEN** no difference is listed

### Requirement: Show the delivery route
The system SHALL list the Received steps from oldest to newest with sending server, receiving server, time and delay since the previous step.

#### Scenario: Route with times
- **WHEN** the headers contain two Received headers 5 seconds apart
- **THEN** two steps are listed in order and the second shows a delay of 5 seconds

#### Scenario: Unreadable time
- **WHEN** a step has no valid time
- **THEN** the step is still listed with its time marked unknown

### Requirement: Results can be copied and exported
The system SHALL offer a copy button for each summary value and a JSON export of the full analysis.

#### Scenario: Export
- **WHEN** a user presses export JSON
- **THEN** the browser downloads valid JSON with the summary, authentication results, warning signs and route
