# Changelog

## Unreleased

## 0.1.3 (2026-12-29)

- Republished from GitHub Actions with npm provenance. No functional changes.

## 0.1.2 (2026-12-24)

- Fixed Simplify's `text` field for HTML-only emails: it now falls back to the HTML body with tags stripped instead of returning an empty string.

## 0.1.1 (2026-12-17)

- Clearer error when Mailosaur answers 403, in particular for Device (Authenticator/TOTP) operations on plans without that feature.
- Documented that Body Contains only matches the HTML body.
- Removed scaffold notes from the repository.
- CI runs on Node.js 22 and 24.
- Publish workflow: npm trusted publishing (OIDC) with provenance, npm >= 11.5.1, no npm token.

## 0.1.0 (2026-12-17)

First release.

- Message: Wait For (polling with Mailosaur's suggested back-off), Get, Get Many, Search, Create, Forward, Delete, Delete All.
- Verification code and link extraction with Code Pattern and Link Filter options, and Simplify output.
- Inbox: Create, Get, Get Many, Update, Delete, with a searchable inbox picker.
- Device: one-time passwords from saved devices or a shared secret; Create, Get Many, Delete.
- Usage: Get Limits, Get Transactions.
- Mailosaur API credential with a credential test.
