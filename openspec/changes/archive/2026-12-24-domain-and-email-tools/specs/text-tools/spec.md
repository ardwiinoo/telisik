# Spec Delta

## ADDED Requirements

### Requirement: Punycode Converter
The system SHALL convert international domain names to their ASCII form and back in the browser, using the same rules as browsers, for one or several names.

#### Scenario: Both directions
- **WHEN** a user enters `münchen.de` or `xn--mnchen-3ya.de`
- **THEN** the page shows the other form

#### Scenario: Damaged name
- **WHEN** a part starts with `xn--` but cannot be decoded
- **THEN** the page says which name is damaged
