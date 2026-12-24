## ADDED Requirements

### Requirement: Categories stay in view
The home page SHALL list the categories in a navigation that stays visible while the user scrolls through the tools. A category SHALL lead to its section, and the section on screen SHALL be marked, also for screen readers.

#### Scenario: Jumping to a category
- **WHEN** a user picks "Encoding"
- **THEN** that section comes into view and "Encoding" is marked in the navigation

#### Scenario: Phone
- **WHEN** the page is 360 px wide
- **THEN** the categories form one row that scrolls sideways by itself, and the page does not

### Requirement: Recently opened tools
The home page SHALL offer the tools that were opened last, five at most, and a way to clear them. Only names of tools may be kept, in the browser, and they MUST NOT be sent.

#### Scenario: Coming back
- **WHEN** a user opens DNS Lookup and returns to the home page
- **THEN** DNS Lookup is under "Recent"

#### Scenario: Clearing
- **WHEN** a user clears the recent tools
- **THEN** nothing about them is left in the browser

## MODIFIED Requirements

### Requirement: Home input recognises the kind of data
The home page input SHALL recognise whether its content is a domain, IP address, URL or username, then show that kind and the matching tools. When the text can also be the name or purpose of a tool, those tools SHALL be shown as well. Recognition MUST happen in the browser without sending the input to the server.

#### Scenario: Domain
- **WHEN** a user types `example.com`
- **THEN** the input is recognised as a domain and DNS Lookup is suggested

#### Scenario: IP address
- **WHEN** a user types `1.1.1.1` or `2606:4700:4700::1111`
- **THEN** the input is recognised as an IP address

#### Scenario: URL
- **WHEN** a user types `https://example.com/login?x=1`
- **THEN** the input is recognised as a URL and DNS Lookup is suggested for the host `example.com`

#### Scenario: Username
- **WHEN** a user types `budi_santoso` or `@budi_santoso`
- **THEN** the input is recognised as a username

#### Scenario: Name of a tool
- **WHEN** a user types `cek loker` or `qr`
- **THEN** Job Offer Checker or QR Code Reader is offered

#### Scenario: Not recognised
- **WHEN** the input matches no known kind and no tool
- **THEN** the system shows examples of supported input and suggests no tool

### Requirement: Search and filter the catalog
The tool search SHALL match names, descriptions, categories and Indonesian names, whatever the order or case of the words. On phones the home page SHALL show a field that opens it.

#### Scenario: Indonesian name
- **WHEN** a user searches for `cek loker`
- **THEN** Job Offer Checker is listed

#### Scenario: Category
- **WHEN** a user searches for `encoding`
- **THEN** the tools of that category are listed

#### Scenario: No match
- **WHEN** nothing matches
- **THEN** the search says so and what to try instead
