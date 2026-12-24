# photo-metadata Specification

## Purpose

Shows users what hidden data a photo carries, especially its location, and lets them remove it before sharing.

## Requirements

### Requirement: Show photo metadata
The system SHALL read metadata from JPEG, PNG, WebP and HEIC photos of up to 50 MB in the browser, and show it grouped, with location data first when present.

#### Scenario: Photo with a location
- **WHEN** a user opens a photo with GPS coordinates
- **THEN** the page warns that the photo reveals a location and shows the coordinates

#### Scenario: Photo without metadata
- **WHEN** a photo has no metadata
- **THEN** the page says none was found

#### Scenario: Unsupported file
- **WHEN** a user opens a file that is not a supported photo or is over 50 MB
- **THEN** the page explains which files are supported

### Requirement: Remove metadata without quality loss
The system SHALL offer a copy of JPEG, PNG and WebP photos without EXIF, GPS, XMP, IPTC, comments or appended data, leaving the image data unchanged. Only the orientation and colour profile SHALL be kept, so the photo looks the same.

#### Scenario: Clean copy
- **WHEN** a user downloads the clean copy of a JPEG with GPS data and an orientation
- **THEN** reading it again shows no metadata except the orientation, and the photo displays the right way up with identical pixels

#### Scenario: HEIC
- **WHEN** a user opens a HEIC photo
- **THEN** its metadata is shown and the page says removal is not supported for this format

#### Scenario: Damaged file
- **WHEN** the structure of a photo cannot be followed to its end
- **THEN** no clean copy is offered and the page says why

### Requirement: Results can be copied and exported
The system SHALL offer a copy button for each value and a JSON export of all metadata shown.

#### Scenario: Export
- **WHEN** a user presses export JSON
- **THEN** the browser downloads valid JSON with the metadata shown
