# result-cache Specification

## Purpose

Saves third-party quotas by reusing recent results, without recording who asked for them.

## Requirements

### Requirement: Recent results are reused
The system SHALL reuse the result of an identical earlier lookup until it expires, for tools that use a third party and whose data changes slowly. A reused result MUST show the time of the original lookup.

#### Scenario: Same lookup twice
- **WHEN** the same IP address is checked twice within the lifetime of its result
- **THEN** the third party is contacted once, and both results show the same check time

#### Scenario: Expired result
- **WHEN** the stored result has expired
- **THEN** the third party is contacted again

### Requirement: Failures are not stored
The system MUST NOT store failed lookups.

#### Scenario: Service recovers
- **WHEN** a lookup fails and the user tries again
- **THEN** the third party is contacted again

### Requirement: Stored results are not linked to a person
Stored results MUST NOT contain the user's IP address or any identifier, and the lookup key SHALL be a keyed hash. Expired results SHALL be deleted within one hour while the app is running.

#### Scenario: Inspecting stored data
- **WHEN** the cache is read directly from the database
- **THEN** it does not show who made a lookup

### Requirement: The cache is optional
If the cache cannot be read or written, the system SHALL still run the lookup.

#### Scenario: Writing fails
- **WHEN** a result cannot be stored
- **THEN** the user still gets the result
