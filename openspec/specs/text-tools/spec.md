# text-tools Specification

## Purpose

Gives developers and investigators quick conversions of text without sending it anywhere.

## Requirements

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

### Requirement: Hash text
The system SHALL show the MD5, SHA-1, SHA-256, SHA-384 and SHA-512 hash of a text in UTF-8, and point out that MD5 and SHA-1 are broken and that none of them suits storing passwords.

#### Scenario: Known text
- **WHEN** the input is `abc`
- **THEN** the MD5 is `900150983cd24fb0d6963f7d28e17f72`

### Requirement: Sign text with a key
The system SHALL compute the HMAC of a text with a key, using SHA-1, SHA-256, SHA-384 or SHA-512, in hexadecimal and Base64. Without a key it MUST ask for one.

#### Scenario: No key
- **WHEN** the key is empty
- **THEN** the page asks for a key and shows no result

### Requirement: Encode and decode Base64 and Base32
The system SHALL encode text as Base64, also in its URL-safe form, and as Base32, and decode both with or without padding. Decoded data that is not text SHALL be shown in hexadecimal.

#### Scenario: Text with accents
- **WHEN** `héllo` is encoded and decoded again
- **THEN** the result is `héllo`

#### Scenario: Binary data
- **WHEN** `/9j/4A==` is decoded
- **THEN** the bytes are shown in hexadecimal with a note that they are not text

### Requirement: Convert hexadecimal and binary
The system SHALL convert text to hexadecimal and binary and back, accepting spaces, commas, colons and `0x`.

#### Scenario: Separated input
- **WHEN** the input is `0x48 0x69`
- **THEN** the text is `Hi`

### Requirement: Encode and decode addresses and HTML
The system SHALL percent-encode and decode text, both as a single value and as a whole address, and encode and decode HTML entities. Decoded HTML MUST be shown as text and never run.

#### Scenario: Script in entities
- **WHEN** `&lt;script&gt;alert(1)&lt;/script&gt;` is decoded
- **THEN** `<script>alert(1)</script>` is shown as text and does not run

### Requirement: ROT13 and Morse code
The system SHALL apply ROT13, and translate text to Morse code and back. Characters without a Morse code SHALL be named rather than dropped silently.

#### Scenario: Unknown character
- **WHEN** `A€` is translated to Morse code
- **THEN** the result is `.-` and the page names `€` as left out

### Requirement: Identify hashes
The system SHALL list the kinds a hash can be, most likely first, from its form alone, and say that several kinds look the same.

#### Scenario: 32 hexadecimal characters
- **WHEN** the input has 32 hexadecimal characters
- **THEN** MD5 and NTLM are both listed

#### Scenario: Password hash with a prefix
- **WHEN** the input starts with `$2b$12$`
- **THEN** bcrypt is identified with a cost of 12

### Requirement: Defang addresses
The system SHALL make links, domains, IP addresses and email addresses in a text unclickable, and restore them. Other text MUST stay the same.

#### Scenario: Link in a sentence
- **WHEN** the input is `Open https://evil.example.com/a.php now.`
- **THEN** the result is `Open hxxps://evil[.]example[.]com/a.php now.`

### Requirement: Punycode Converter
The system SHALL convert international domain names to their ASCII form and back in the browser, using the same rules as browsers, for one or several names.

#### Scenario: Both directions
- **WHEN** a user enters `münchen.de` or `xn--mnchen-3ya.de`
- **THEN** the page shows the other form

#### Scenario: Damaged name
- **WHEN** a part starts with `xn--` but cannot be decoded
- **THEN** the page says which name is damaged
