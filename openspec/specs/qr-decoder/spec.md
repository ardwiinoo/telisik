# qr-decoder Specification

## Purpose

Shows what a QR code holds before anyone opens or pays it.

## Requirements

### Requirement: Read a QR code from an image
The system SHALL read a QR code from an image file, dropped image or pasted screenshot in the browser, and show its content without opening it.

#### Scenario: Link
- **WHEN** the code holds a web address
- **THEN** the address is shown with its domain, and the page offers Telisik's tools to check it

#### Scenario: No code
- **WHEN** no QR code can be read
- **THEN** the page says so and how to take a better picture

### Requirement: Explain known contents
The system SHALL name the kind of content, such as a link, Wi-Fi network, contact or payment, and list its parts.

#### Scenario: QRIS
- **WHEN** the code is a QRIS payment code
- **THEN** the name and city of the merchant and any fixed amount are shown, with the advice to compare the name with the shop

#### Scenario: Damaged payment code
- **WHEN** the checksum of a QRIS code is wrong
- **THEN** the page warns not to pay it
