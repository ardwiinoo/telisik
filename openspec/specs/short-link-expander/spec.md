# short-link-expander Specification

## Purpose

Shows where a short link leads before the user opens it.

## Requirements

### Requirement: Show every step
The system SHALL follow the redirects of a link through `safe-fetch` and show each address in order with its status code, and the final address clearly marked. The final page's content MUST NOT be shown.

#### Scenario: Short link
- **WHEN** a short link redirects twice
- **THEN** all three addresses are shown in order and the last is marked as the destination

#### Scenario: No redirect
- **WHEN** the link does not redirect
- **THEN** the page says it leads nowhere else

### Requirement: Broken chains keep their steps
When a step fails or is refused, the system SHALL show the steps up to there and what went wrong.

#### Scenario: Destination is down
- **WHEN** a short link redirects to a host that does not exist
- **THEN** the page shows the steps and that the last address could not be opened

#### Scenario: Destination is private
- **WHEN** a short link redirects to a private address
- **THEN** the page shows that address and says it was not opened because it is inside a private network

### Requirement: Limits are stated
The page SHALL state that redirects made by scripts inside a page are not followed, and link the destination to nothing that opens by accident.

#### Scenario: Destination shown
- **WHEN** the destination is shown
- **THEN** it is plain text with a copy button, with an option to scan it, not a link that opens it
