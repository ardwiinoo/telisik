# job-offer-checker Specification

## Purpose

Helps job seekers judge a job offer before they reply, pay or share personal data.

## Requirements

### Requirement: Rate the risk with reasons
The system SHALL give a job offer one of the levels of a verdict from its text, and optionally a link, an HR email address, a company name and an address. Every sign that raises the risk SHALL be explained. The result MUST NOT call an offer certainly a scam or certainly safe.

#### Scenario: Several signs
- **WHEN** an offer asks for an administration fee and is handled through Telegram
- **THEN** the level is High risk and both signs are listed with an explanation

#### Scenario: No signs
- **WHEN** nothing suspicious is found
- **THEN** the level is No signs of danger, and the page says that this does not prove the offer is real

#### Scenario: Age of a domain not found
- **WHEN** nothing suspicious is found, but the age of a domain could not be looked up
- **THEN** the level is Needs a look and the page names the domain

#### Scenario: No text
- **WHEN** the text of the offer is empty
- **THEN** the page asks for it and gives no rating

### Requirement: Recognise requests for payment
The system SHALL recognise requests for payment in Indonesian and English. It MUST NOT count sentences that deny a payment or say that the company covers a cost.

#### Scenario: Fee requested
- **WHEN** the text says "peserta wajib transfer biaya seragam Rp 350.000"
- **THEN** a request for payment is reported, quoting that sentence

#### Scenario: Fee denied
- **WHEN** the text says "Proses rekrutmen tidak dipungut biaya apa pun"
- **THEN** no request for payment is reported

### Requirement: Recognise unlikely pay
The system SHALL report pay in rupiah that is very high for work that needs no experience or degree, or that is paid per day in millions, and state that the limits are an estimate.

#### Scenario: High pay without experience
- **WHEN** the text offers "gaji 25 juta per bulan, tanpa pengalaman"
- **THEN** unlikely pay is reported

#### Scenario: High pay for a specialist
- **WHEN** the text offers 25 million per month and asks for 5 years of experience
- **THEN** unlikely pay is not reported

### Requirement: Check contact details and links
The system SHALL report contact through Telegram or WhatsApp, free email addresses, links to bare IP addresses, short links, app files, lookalike names and free website builders, whether they are in the text or in their own field.

#### Scenario: Free email address
- **WHEN** the HR email address is at a free provider
- **THEN** it is reported as a weak sign with the note that small businesses use them too

#### Scenario: App file
- **WHEN** a link ends in `.apk`
- **THEN** it is reported as a strong sign with the advice not to install it

### Requirement: Check the age of domains
The system SHALL look up when the domains of the email address and links were registered. A domain younger than 90 days or not registered at all is a strong sign. When the age cannot be found, the page MUST say so instead of treating it as harmless.

#### Scenario: New domain
- **WHEN** the domain of the email address was registered 10 days ago
- **THEN** it is reported with its age

#### Scenario: Lookup fails
- **WHEN** the registry does not answer
- **THEN** the rest of the result is shown and the age is listed as not checked

### Requirement: Offer manual checks
The page SHALL link to the company search of AHU Online, to Google Maps for the address and to a search for the company's official website, and say what to look for in each.

#### Scenario: Company and address given
- **WHEN** a company name and an address are entered
- **THEN** the links to Google Maps and the web search contain them, and the name can be copied for AHU Online

### Requirement: The offer stays in the browser
The text, email address, company name and address MUST NOT be sent to Telisik or stored. Only domain names found in the email address and links SHALL be sent, and the page MUST say so.

#### Scenario: Checking an offer
- **WHEN** a user checks an offer with a link to `https://karir.example.com/apply?id=7`
- **THEN** the only data sent is the registered domain `example.com`
