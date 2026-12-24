# image-inspection Specification

## Purpose

Lets people hide parts of an image safely and look for differences and edits.

## Requirements

### Requirement: Cover parts of an image
The system SHALL let users cover areas of an image with solid boxes, with a pointer or the keyboard, and save a new image in which the covered pixels and the metadata are gone.

#### Scenario: Saving
- **WHEN** a user covers an area and saves
- **THEN** the area is one solid colour in the saved file, at the original size

#### Scenario: Keyboard
- **WHEN** a user only has a keyboard
- **THEN** they can add, move, size and remove boxes

### Requirement: Compare two images
The system SHALL say whether two images are the same file, have the same pixels, or look alike, and show where they differ.

#### Scenario: Same picture saved again
- **WHEN** two images show the same picture at different sizes or quality
- **THEN** the page says that they look alike and gives a similarity

#### Scenario: Different sizes
- **WHEN** the images differ in size
- **THEN** the page says that one was scaled for the comparison

### Requirement: Error level analysis
The system SHALL show how strongly each part of an image changes when it is saved again as JPEG, with adjustable quality and brightness, and explain how to read the picture. It MUST NOT decide whether the image is edited.

#### Scenario: Reading the result
- **WHEN** the analysis is shown
- **THEN** the page says that edges and text are always brighter and that a difference is not proof
