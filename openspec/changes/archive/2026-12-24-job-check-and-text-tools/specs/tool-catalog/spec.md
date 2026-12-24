# Spec Delta

## MODIFIED Requirements

### Requirement: Catalog shows every tool
The home page SHALL show every tool in the catalog, grouped by category, each with its name and a short description of what it does.

#### Scenario: Opening the home page
- **WHEN** a user opens the home page
- **THEN** all tools are visible under their categories

## ADDED Requirements

### Requirement: Search and filter the catalog
The home page SHALL offer a search field and a category filter that work together. Search SHALL match names, descriptions, categories and Indonesian names, whatever the order or case of the words. The number of matches SHALL be stated, also to screen readers.

#### Scenario: Indonesian name
- **WHEN** a user searches for `cek loker`
- **THEN** Job Offer Checker is listed

#### Scenario: Category
- **WHEN** a user picks the category "Encoding"
- **THEN** only tools in that category are listed

#### Scenario: No match
- **WHEN** nothing matches
- **THEN** the page says so and offers to clear the search and filter
