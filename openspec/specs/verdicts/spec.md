# verdicts Specification

## Purpose

Shows how risky a result is, the same way in every tool, so that users understand it at a glance and know what to do.

## Requirements

### Requirement: Five levels
A tool that judges a risk SHALL give its result one of five levels: Info, No signs of danger, Needs a look, High risk, or Could not be checked. It SHALL give the reasons for the level.

#### Scenario: Nothing found
- **WHEN** a check finishes and finds nothing suspicious
- **THEN** the level is "No signs of danger" and the text says that this is no guarantee

#### Scenario: Check failed
- **WHEN** a service is down or does not answer in time
- **THEN** the level is "Could not be checked", and never "No signs of danger"

#### Scenario: Part of the check failed
- **WHEN** one of several checks fails and the others find nothing
- **THEN** the level is not "No signs of danger"

### Requirement: Levels without colour
Each level SHALL have its own icon shape and label. Text on the card SHALL have a contrast of at least 4.5 to 1.

#### Scenario: Black and white
- **WHEN** the page is shown without colour
- **THEN** the five levels can still be told apart

### Requirement: Calm movement
The colour SHALL change from neutral to the level once, within 900 ms. While loading, the neutral light pulses slowly. High risk MUST NOT blink. With reduced motion the colour changes at once.

#### Scenario: Reduced motion
- **WHEN** the device asks for reduced motion
- **THEN** no light moves or pulses

### Requirement: Fixed rules per tool
Every tool that judges a risk SHALL derive its level from fixed, tested rules, and use the same component to show it. Changes to the levels need the approval of the owner.

#### Scenario: The same input twice
- **WHEN** a service gives the same answer twice
- **THEN** the level is the same

#### Scenario: Tool without a judgement
- **WHEN** a tool only explains or converts something, such as a DNS lookup
- **THEN** its result has no verdict
