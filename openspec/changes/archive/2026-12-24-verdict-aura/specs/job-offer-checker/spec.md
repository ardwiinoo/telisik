## MODIFIED Requirements

### Requirement: Rate the risk with reasons
The system SHALL give a job offer one of the levels of a verdict from its text, and optionally a link, an HR email address, a company name and an address. Every sign that raises the risk SHALL be explained. The result MUST NOT call an offer certainly a scam or certainly safe.

#### Scenario: Several signs
- **WHEN** an offer asks for an administration fee and is handled through Telegram
- **THEN** the level is High risk and both signs are listed with an explanation

#### Scenario: No signs
- **WHEN** nothing suspicious is found
- **THEN** the level is No signs of danger, and the page says that this does not prove the offer is real

#### Scenario: Age of a domain not found
- **WHEN** nothing suspicious is found, but the age of a domain could not be looked up
- **THEN** the level is Needs a look and the page names the domain

#### Scenario: No text
- **WHEN** the text of the offer is empty
- **THEN** the page asks for it and gives no rating
