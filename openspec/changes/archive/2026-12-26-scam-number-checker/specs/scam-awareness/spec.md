## MODIFIED Requirements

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
