## Why

Scammers copy the account of a shop, a friend or a celebrity under a similar name. Someone who gets a message from such an account wants to know on which platforms the username is in use and to look at the profile itself, without opening five apps.

## What Changes

- A new tool, Social Account Checker (Anti-fraud), takes a username with or without "@".
- It shows on which social platforms the username is in use, with the search of Username Checker limited to social platforms.
- A TikTok tab shows TikTok's official creator profile embed. Instagram and Facebook tabs have a button that opens the profile.
- Nothing is loaded from TikTok before the user presses Check and opens the TikTok tab.
- Neither the username, the results nor a history is stored. Unlike Username Checker, this tool keeps no recent results.
- The list of sites loses one site whose name reveals the sexual orientation of its members, which the spec already forbids.

Out of scope: Instagram Business Discovery and the Facebook Page Plugin. The design lists what Meta requires for them. They wait for a decision of the owner.

## Capabilities

### New Capabilities

- `social-account-checker`: where a username is in use, and the public profile as the platform itself shows it.

### Modified Capabilities

- `platform-operations`: pages may show a frame from www.tiktok.com.

## Impact

One tool folder, two API routes, a shared module for the username search, a frame source in the Content-Security-Policy and TikTok on the status page. No new library, key or migration.
