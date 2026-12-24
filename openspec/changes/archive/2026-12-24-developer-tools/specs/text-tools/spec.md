# Spec Delta

## MODIFIED Requirements

### Requirement: Shared behaviour of text tools
Every text tool SHALL convert its input while the user types, offer an example, give each result its own copy button, and explain input that cannot be converted. Tools that are slow on purpose, such as those that derive a key from a password, SHALL wait for a button instead and clear the result when the input changes. The input MUST NOT be sent, stored or put in the page address. Input over the limit of the tool, at most 1 million characters, SHALL be refused with an explanation.

#### Scenario: Typing
- **WHEN** a user types or pastes text
- **THEN** the result follows without pressing a button

#### Scenario: Slow tool
- **WHEN** a user changes the text after encrypting it
- **THEN** the old result disappears until the button is pressed again

#### Scenario: Input that cannot be converted
- **WHEN** a user decodes text that is not valid Base64
- **THEN** the page says what is wrong and shows no result

#### Scenario: Changing direction
- **WHEN** a user switches from encoding to decoding
- **THEN** the same input is converted in the other direction
