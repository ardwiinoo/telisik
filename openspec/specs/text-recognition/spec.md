# text-recognition Specification

## Purpose

Turns the text in a screenshot or photo into text that can be copied and checked.

## Requirements

### Requirement: Read text in an image
The system SHALL read Indonesian and English text in an image in the browser, show progress, and give text that can be copied.

#### Scenario: Screenshot
- **WHEN** a user chooses a screenshot of a chat
- **THEN** its text is shown with how sure the recognition is, and can be sent to no one but copied

#### Scenario: No text
- **WHEN** no text is found
- **THEN** the page says so and what helps

### Requirement: No third party
Program and language data SHALL come from Telisik itself, and the image MUST NOT leave the browser.

#### Scenario: Network traffic
- **WHEN** a user reads an image
- **THEN** the browser only makes requests to Telisik, none of which contains the image or its text
