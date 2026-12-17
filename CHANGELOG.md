# Changelog

## Unreleased

- Clearer error when Mailosaur answers 403, in particular for Device (Authenticator/TOTP) operations on plans without that feature.
- Documented that Body Contains only matches the HTML body.

## 0.1.0 (2026-12-17)

First release.

- Message: Wait For (polling with Mailosaur's suggested back-off), Get, Get Many, Search, Create, Forward, Delete, Delete All.
- Verification code and link extraction with Code Pattern and Link Filter options, and Simplify output.
- Inbox: Create, Get, Get Many, Update, Delete, with a searchable inbox picker.
- Device: one-time passwords from saved devices or a shared secret; Create, Get Many, Delete.
- Usage: Get Limits, Get Transactions.
- Mailosaur API credential with a credential test.
