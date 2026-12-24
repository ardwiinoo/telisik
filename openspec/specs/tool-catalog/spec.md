# tool-catalog Specification

## Purpose

Helps users find the right one of Telisik's tools, whether by browsing, searching, or pasting the data they want to check.

## Requirements

### Requirement: Catalog shows every tool
The home page SHALL show every tool in the catalog, grouped by category, each with its name and a short description of what it does.

#### Scenario: Opening the home page
- **WHEN** a user opens the home page
- **THEN** all tools are visible under their categories

### Requirement: Unavailable tools are marked honestly
The system SHALL mark tools that are not built yet with the text "Not available yet" and MUST NOT link to their pages.

#### Scenario: Seeing a tool that is not built
- **WHEN** the catalog contains a tool that is not built yet
- **THEN** it is labelled "Not available yet" and cannot be clicked or focused as a link

#### Scenario: Opening the address of a tool that is not built
- **WHEN** a user directly opens the address of an unavailable or unknown tool
- **THEN** the system responds with status 404 and a page that links back to the tool list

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

### Requirement: Suggestions carry the input to the tool
When a user picks a suggested tool, the system SHALL open that tool's page with the input filled in and run it immediately. URL Scanner MUST only fill in the input, because it shares the link with a third party and the user has to read that first. The input MUST NOT appear in the part of the address that is sent to the server.

#### Scenario: Picking DNS Lookup from the suggestions
- **WHEN** a user types `example.com` on the home page and picks DNS Lookup
- **THEN** the DNS Lookup page opens, its field contains `example.com`, and the lookup runs

#### Scenario: Picking URL Scanner from the suggestions
- **WHEN** a user picks URL Scanner for a link
- **THEN** the page opens with the link filled in and sends nothing until the user presses Scan

### Requirement: Switch tools by keyboard
The system SHALL open tool search with Ctrl+K or Cmd+K from any page, and provide a visible button for the same function.

#### Scenario: Finding a tool
- **WHEN** a user presses Ctrl+K, types `dns`, and presses Enter
- **THEN** the DNS Lookup page opens

#### Scenario: Closing search
- **WHEN** tool search is open and the user presses Escape
- **THEN** search closes and focus returns to the previous element

### Requirement: Pages work on small screens and by keyboard
Every page SHALL be usable at 360 px wide without the page scrolling sideways, and every action SHALL be possible by keyboard with a visible focus indicator.

#### Scenario: 360 px screen
- **WHEN** the home page or a tool page is opened at 360 px wide
- **THEN** the page does not scroll sideways and long values can still be read in full

#### Scenario: Without a mouse
- **WHEN** a user only uses the keyboard
- **THEN** they can run a lookup, copy a row, and export the results

### Requirement: Animation respects user preference
Animation SHALL only be used to show a change of state, and MUST be turned off when the device asks for reduced motion.

#### Scenario: Reduced motion
- **WHEN** the device has `prefers-reduced-motion` enabled and results appear
- **THEN** the results show immediately without movement

### Requirement: Tool pages state where input is processed
Every available tool's page SHALL state whether its input is processed in the browser or on the server, and name the third-party service it uses if there is one.

#### Scenario: Browser tool without a service
- **WHEN** a user opens JWT Decoder
- **THEN** the page states that it runs in the browser and that nothing entered is sent

#### Scenario: Tool with a service
- **WHEN** a user opens DNS Lookup
- **THEN** the page states that the lookup runs on Telisik's server and uses Cloudflare DoH

### Requirement: Browser tools keep input in the browser
Tools that run in the browser MUST NOT send files, passwords, tokens or email content anywhere, and MUST NOT put them in the page address or keep them after the page is closed. The one exception is the partial password hash described in `password-breach-check`.

#### Scenario: Using a browser tool
- **WHEN** a user decodes a token, analyses email headers, opens a photo or generates a password
- **THEN** the browser makes no network request containing any of that data

#### Scenario: Form submitted before the page is ready
- **WHEN** a form on a browser tool is submitted before its script has loaded
- **THEN** the input does not appear in the page address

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

### Requirement: Short list of suggestions
The home page SHALL show at most six suggested tools at first, the most general ones first, and offer a button that shows the rest.

#### Scenario: Domain
- **WHEN** a user types `example.com`
- **THEN** six tools are shown, DNS Lookup first, with a button that names how many more there are

#### Scenario: Few suggestions
- **WHEN** a user types a username
- **THEN** all matching tools are shown and there is no button

### Requirement: General tools first
The home page SHALL suggest tools that answer a narrow question after the general ones.

#### Scenario: URL
- **WHEN** a user types a web address
- **THEN** DNS Lookup is among the first six suggestions, and tools such as Compression Checker follow after the button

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
