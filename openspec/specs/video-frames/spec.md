# video-frames Specification

## Purpose

Takes sharp still images from a video, for searching or evidence.

## Requirements

### Requirement: Save frames of a video
The system SHALL open a video in the browser, move through it in small steps, and save the current frame as PNG at full size.

#### Scenario: One frame
- **WHEN** a user moves to a moment and saves the frame
- **THEN** a PNG with the size of the video is saved, with the time in its name

#### Scenario: Unsupported video
- **WHEN** the browser cannot play the file
- **THEN** the page says so and which formats usually work

### Requirement: Overview of a video
The system SHALL show frames spread evenly over the video, from which one can be picked.

#### Scenario: Picking a frame
- **WHEN** a user picks a frame from the overview
- **THEN** the video moves to that moment
