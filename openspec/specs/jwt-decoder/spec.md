# jwt-decoder Specification

## Purpose

Lets developers read the contents and validity period of a JSON Web Token without sending it to a website.

## Requirements

### Requirement: Decode a token
The system SHALL decode the header and payload of a signed JSON Web Token, with or without a `Bearer ` prefix, and show them as formatted JSON with the original values unchanged.

#### Scenario: Valid token
- **WHEN** a user pastes a token
- **THEN** the header and payload are shown as formatted JSON

#### Scenario: Large numbers
- **WHEN** the payload contains the number `12345678901234567890`
- **THEN** exactly that number is shown

#### Scenario: Broken token
- **WHEN** the text does not have three parts, or a part is not valid Base64URL JSON
- **THEN** the page names the part that is wrong

#### Scenario: Encrypted token
- **WHEN** the token has five parts
- **THEN** the page says it is encrypted and cannot be read without its key

### Requirement: Explain validity times
The system SHALL show `exp`, `nbf` and `iat` as readable local times and state whether the token has expired or is not valid yet.

#### Scenario: Expired token
- **WHEN** `exp` is in the past
- **THEN** the token is marked as expired together with the time it expired

### Requirement: Signature is not verified
The page SHALL state that the signature is not checked, and MUST warn when the token's algorithm is `none`.

#### Scenario: Unsigned token
- **WHEN** the header has `"alg":"none"`
- **THEN** the page warns that the token is unsigned and anyone could have written it

### Requirement: Results can be copied and exported
The system SHALL offer copy buttons for the header and payload, and a JSON export of both.

#### Scenario: Copy the payload
- **WHEN** a user presses copy on the payload
- **THEN** the formatted payload is on the clipboard
