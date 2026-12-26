# scam-awareness Specification

## Purpose

Helps people recognise fraud in a chat, in messages and at online shops.

## Requirements

### Requirement: Find scam patterns in a chat
The system SHALL look for known scam patterns in an Indonesian or English message in the browser, and give one of the levels of a verdict with the matched sentences and the reason for each. It MUST NOT claim that a message is certainly a scam or certainly safe.

#### Scenario: Asking for a code
- **WHEN** a message asks for an OTP
- **THEN** the level is High risk and the sentence is quoted

#### Scenario: A warning about codes
- **WHEN** a message says never to share an OTP
- **THEN** that sentence is not counted

#### Scenario: Nothing found
- **WHEN** no pattern matches
- **THEN** the page says that this does not prove the message is honest

#### Scenario: Pressure to transfer
- **WHEN** a message tells the reader to transfer money at once
- **THEN** the pressure is a sign, and the sentence is quoted

#### Scenario: Fee for a job
- **WHEN** a message about a job asks for a fee, such as for a uniform
- **THEN** the level is High risk

### Requirement: Phishing quiz
The system SHALL show messages one at a time, let the user judge each as phishing or genuine, and explain the answer after each one. Companies and addresses MUST be invented.

#### Scenario: Answering
- **WHEN** a user judges a message
- **THEN** the page says whether that was right and which details give it away

#### Scenario: Finishing
- **WHEN** the last message is answered
- **THEN** the score is shown and the quiz can be started again

### Requirement: Online shop checklist
The system SHALL offer checks to do before paying an online shop, each explaining how to do it, and sum up the answers live. Answers MUST NOT be stored or sent.

#### Scenario: A serious warning
- **WHEN** a user marks a serious check as wrong
- **THEN** the page advises not to pay

#### Scenario: Already paid
- **WHEN** a user has already paid a fraudulent shop
- **THEN** the page names the official places to report it
