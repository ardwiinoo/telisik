# tool-favourites Specification

## Purpose

Brings people back quickly to the tools they use most, without an account.

## Requirements

### Requirement: Star tools
The home page and every tool page SHALL let users add a tool to their favourites or remove it. Favourites SHALL be the first section of the list and of the category navigation, and the tools also stay in their category.

#### Scenario: Adding a favourite
- **WHEN** a user stars a tool on its page and opens the home page
- **THEN** the tool is listed under "Favourites"

#### Scenario: No favourites
- **WHEN** nothing is starred
- **THEN** there is no favourites section

### Requirement: Favourites stay on the device
Favourites SHALL be kept in the browser and survive a reload. Only the names of tools may be stored, and they MUST NOT be sent. When storage is blocked, the rest of the page MUST keep working.

#### Scenario: Reload
- **WHEN** a user stars a tool and reloads the page
- **THEN** the tool is still a favourite
