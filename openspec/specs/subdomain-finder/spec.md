# subdomain-finder Specification

## Purpose

Lists the subdomains of a domain that appear in public certificates, so owners can find forgotten services.

## Requirements

### Requirement: List subdomains from certificates
The system SHALL list the unique names under the given domain found in public certificates, sorted, with the date of the newest certificate. Names outside the domain MUST be left out. Wildcard names SHALL be marked as such.

#### Scenario: Certificates exist
- **WHEN** certificates list `www.example.com`, `*.example.com` twice and `other.org`
- **THEN** the results contain `www.example.com` and `*.example.com` once each and not `other.org`

#### Scenario: Nothing found
- **WHEN** no certificate lists a name under the domain
- **THEN** the page says none were found and that subdomains without a public certificate cannot be seen

### Requirement: Long lists stay usable
The page SHALL offer a filter and one button to copy all names, and state how many there are. If the list is shortened, it MUST say so.

#### Scenario: Filtering
- **WHEN** a user types `mail` in the filter
- **THEN** only names containing `mail` are listed

### Requirement: crt.sh problems are explained
When crt.sh fails or is overloaded, the system SHALL say so, note that this is common, and offer a retry. It MUST NOT report that nothing was found.

#### Scenario: Overloaded
- **WHEN** crt.sh answers with 502 or 429
- **THEN** the page says crt.sh is overloaded and offers a retry
