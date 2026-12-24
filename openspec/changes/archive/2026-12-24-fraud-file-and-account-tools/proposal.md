# Proposal

## Why

Phase 2 has 17 tools left: five against fraud, nine for files and images, and three for passwords and accounts. They complete the 100 tools of the PRD. Nearly all of them handle private material, so they run in the browser.

## What Changes

- Anti-fraud: Lookalike Domains, QR Code Reader, Scam Chat Checker, Phishing Quiz, Online Shop Checklist.
- File: PDF Metadata, Office Metadata, File Checksum, File Type Checker, Image Redactor, Image Compare, Error Level Analysis, Video Frames, Text from Image (OCR).
- Account: Passphrase Generator, Password Strength, TOTP Codes.
- One shared file field, which also accepts a dropped file, for every tool that opens a file.
- The Content-Security-Policy allows videos that the page itself made from a chosen file. The text recognition worker gets a policy of its own that allows WebAssembly.

Out of scope: `/status` and status badges, the Verdict Aura of phase 3, editing PDF or Office files, reading QR codes from a live camera.

## Capabilities

### New Capabilities

- `lookalike-domains`: registered names that resemble a domain, and well-known names it resembles.
- `scam-awareness`: scam patterns in a chat, a phishing quiz, and a checklist for online shops.
- `qr-decoder`: what a QR code holds before anyone acts on it, including QRIS.
- `document-metadata`: hidden details in PDF and Office files.
- `file-identity`: checksums of a file and its real type.
- `image-inspection`: covering parts of an image, comparing two images, and error level analysis.
- `video-frames`: saving single frames of a video.
- `text-recognition`: reading the text in an image.
- `account-secrets`: passphrases, password strength and one-time codes.

### Modified Capabilities

- `platform-operations`: the Content-Security-Policy allows videos from a chosen file, and WebAssembly only in the text recognition worker.

## Impact

- **Code**: 17 folders under `src/tools/`, a shared file field, a shared ZIP reader, one API route.
- **Dependencies**: `pdfjs-dist`, `qr`, `tesseract.js` with English and Indonesian data, and `@zxcvbn-ts`. All are served by Telisik itself and downloaded only by the page that needs them.
- **Data**: EFF large word list (CC BY 3.0 US) and an Indonesian word list (CC BY 4.0), with attribution.
- **Third-party services**: Cloudflare DoH for Lookalike Domains. No new key.
- **Image**: about 16 MB larger because of text recognition.
