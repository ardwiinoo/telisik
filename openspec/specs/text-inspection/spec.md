# text-inspection Specification

## Purpose

Points out what is hidden or easily missed in a text: trackers, imitated letters, and addresses inside logs.

## Requirements

### Requirement: Remove trackers from links
The system SHALL remove known tracking parameters from every link in a text, and unwrap links that pass through the redirect pages of large sites. It SHALL list what was removed. Everything else in the link MUST stay the same.

#### Scenario: Shared link
- **WHEN** the input is `https://example.com/p?id=7&utm_source=mail&fbclid=abc#top`
- **THEN** the result is `https://example.com/p?id=7#top`, with `utm_source` and `fbclid` listed

#### Scenario: Nothing to remove
- **WHEN** a link has no known trackers
- **THEN** it stays the same and the page says that no known trackers were found

### Requirement: Find lookalike characters
The system SHALL point out letters from other scripts that imitate Latin letters, and invisible or direction-changing characters, each with its position, code point and the letter it imitates. It SHALL show the text as it reads in plain letters, and decode names that start with `xn--`.

#### Scenario: Imitated domain
- **WHEN** the input is `аpple.com` with a Cyrillic `а`
- **THEN** that letter is listed as U+0430, and `apple.com` is shown as what it imitates

#### Scenario: Text in another script
- **WHEN** the input is an ordinary Russian sentence
- **THEN** its letters are not reported as imitations

### Requirement: Extract addresses from logs
The system SHALL list the unique links, IP addresses and email addresses in a text with how often each occurs, most frequent first, also when they are defanged, and export them as JSON.

#### Scenario: Access log
- **WHEN** a log contains `203.0.113.7` three times and `198.51.100.2` once
- **THEN** both are listed with those counts in that order

#### Scenario: Numbers that are not addresses
- **WHEN** the text contains `version 1.2.3.4.5` or `999.1.1.1`
- **THEN** no IP address is listed for them
