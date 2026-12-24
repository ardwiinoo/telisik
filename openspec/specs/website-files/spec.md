# website-files Specification

## Purpose

Reads the files and tags that a website publishes for search engines, chat apps and security researchers.

## Requirements

### Requirement: Robots.txt
The system SHALL tell for well-known search engines and AI crawlers whether they may open the entered path, following RFC 9309, and list the sitemaps and rules of the file. It MUST state that the file is a request and not a protection.

#### Scenario: Longest rule wins
- **WHEN** the file has `Disallow: /a` and `Allow: /a/b`
- **THEN** `/a/b/c` may be opened

#### Scenario: No file
- **WHEN** the site answers with 404
- **THEN** the page says that every crawler may open everything

### Requirement: Sitemap
The system SHALL find the sitemap through robots.txt or the usual address, count its pages, follow an index to a limited number of sitemaps, and point out mistakes that make search engines ignore it.

#### Scenario: Index
- **WHEN** the sitemap is an index with more parts than are read
- **THEN** the page says how many parts were counted

#### Scenario: Not a sitemap
- **WHEN** the address answers with a web page
- **THEN** the page says that there is no sitemap there

### Requirement: Link preview
The system SHALL show how a link looks when it is shared, with the title, description and image it would use, and list what is missing. The browser of the visitor MUST NOT contact the site.

#### Scenario: Fallback
- **WHEN** a page has a `<title>` but no `og:title`
- **THEN** the title is used in the preview and the missing tag is listed

### Requirement: Security.txt
The system SHALL find the security.txt of a domain, show its fields, and check the rules of RFC 9116.

#### Scenario: Expired file
- **WHEN** the `Expires` date is in the past
- **THEN** the page says that the file must not be used any more
