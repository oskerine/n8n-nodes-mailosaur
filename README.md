# n8n-nodes-mailosaur

[![npm](https://img.shields.io/npm/v/n8n-nodes-mailosaur.svg)](https://www.npmjs.com/package/n8n-nodes-mailosaur)
[![CI](https://github.com/oskerine/n8n-nodes-mailosaur/actions/workflows/ci.yml/badge.svg)](https://github.com/oskerine/n8n-nodes-mailosaur/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

An [n8n](https://n8n.io) community node for [Mailosaur](https://mailosaur.com), the email and SMS testing service.
Use it in test and QA workflows to **wait for a sign-up or password-reset email, pull out the verification code or magic link**, check SMS one-time passwords, generate TOTP codes for 2FA test users and keep your test inboxes clean.

This is a community project. It is not made or endorsed by Mailosaur.

- [Installation](#installation)
- [Credentials](#credentials)
- [Operations](#operations)
- [Usage](#usage)
- [Examples](#examples)
- [Compatibility](#compatibility)
- [Development](#development)

## Installation

Follow the [installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) in the n8n community nodes documentation.
In n8n: **Settings → Community Nodes → Install**, enter `n8n-nodes-mailosaur`.

## Credentials

The node uses a Mailosaur API key (HTTP Basic auth with the key as the user name).

1. Sign in to the [Mailosaur Dashboard](https://mailosaur.com/app). A free trial works.
2. Open **API keys** (account settings). Create an account key, or an inbox-scoped key if you only want the node to see one inbox.
3. In n8n, create a **Mailosaur API** credential and paste the key into **API Key**.
4. Click **Test**. n8n calls `GET /api/servers` to check the key.

Your inbox ID is the first part of its email domain: for `abcd1234.mailosaur.net` the ID is `abcd1234`. Any address at that domain (`anything@abcd1234.mailosaur.net`) delivers into the inbox.

## Operations

| Resource | Operations                                                                                                            |
| -------- | --------------------------------------------------------------------------------------------------------------------- |
| Message  | **Wait For** (poll until a matching email or SMS arrives), Get, Get Many, Search, Create, Forward, Delete, Delete All |
| Inbox    | Create, Get, Get Many, Update (rename), Delete                                                                        |
| Device   | Get One-Time Password, Generate One-Time Password (from a shared secret), Create, Get Many, Delete                    |
| Usage    | Get Limits, Get Transactions                                                                                          |

Inboxes are picked from a searchable list or entered by ID.

### Codes and links

**Get** and **Wait For** add the verification code and links of the message:

- `code` / `codes`: codes Mailosaur detected in the message. If it found none, standalone 4–8 digit numbers. Set **Code Pattern** (a regular expression; the first capture group is used) for any other format.
- `link` / `links`: unique links from the HTML and text body. **Link Filter** keeps links that contain a text, or match `/regex/`.

With **Simplify** on (default) the output has at most 10 fields: `id, type, received, subject, from, to, code, link, links, text`. `text` is the plain-text body, or the HTML body with tags stripped when a message has no text part. Turn it off to get the full Mailosaur message plus an `extracted` object.

### Waiting

**Wait For** polls Mailosaur's search API with the back-off Mailosaur suggests (the `x-ms-delay` header, like the official clients) until a message matches or the timeout passes.

- **Search Criteria**: Sent To, Sent From, Subject Contains, Body Contains, Match All/Any. At least one is required.
- **Body Contains** is matched by Mailosaur against the HTML body only. A message that has only a plain-text body is not found by it, so search by subject or recipient in that case.
- **Look Back (Minutes)** (default 60) or **Received After**: ignore older messages. For reliable tests set **Received After** to the time your workflow triggered the email, e.g. `{{ $('Trigger').item.json.startedAt }}`.
- **Error on Timeout** off: output `{ "found": false }` instead of failing, so you can branch on it.

Delete operations return `{ "deleted": true }`.

## Usage

A typical sign-up test:

1. Generate a unique address: `signup-{{ $now.toMillis() }}@abcd1234.mailosaur.net`.
2. Call your app's sign-up API (HTTP Request node) with that address.
3. **Mailosaur → Message → Wait For**, Sent To = that address, Timeout 60 s.
4. Use `{{ $json.code }}` or `{{ $json.link }}` to finish the flow (another HTTP Request).
5. **Mailosaur → Message → Delete** to clean up.

Message → **Create** (with _Send To Verified Address_ off) puts a test message straight into an inbox without sending email. That is handy for trying the node without an app.

For 2FA test users, save the user's TOTP secret as a **Device**, then use **Get One-Time Password** in each run. The Authenticator (2FA) API is only part of some Mailosaur plans; if your plan or trial does not include it, Device operations fail with a 403 error that says so.

The node can be used as an AI agent tool.

## Examples

Ready-to-import workflows are in [`examples/`](examples):

- `01-wait-for-signup-email.json`: create a test message, wait for it, extract the code and link, delete it.
- `02-inbox-housekeeping.json`: list inboxes and messages, delete all messages in an inbox.
- `03-totp-for-2fa-user.json`: generate a one-time password from a shared secret.

## Compatibility

- n8n 1.x and 2.x (tested with n8n 2.50 on Node.js 20, 22 and 24).
- No runtime dependencies.

## Development

```bash
npm install
npm run lint
npm test        # unit tests (no network)
npm run build
```

The API logic lives in [`core/`](core) (no n8n imports, unit-tested with a fake transport). The node in [`nodes/Mailosaur`](nodes/Mailosaur) only maps parameters to it. See [CONTRIBUTING.md](CONTRIBUTING.md) for how to add an operation or a code extractor.

## Resources

- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)
- [Mailosaur API reference](https://mailosaur.com/docs/api)

## Related Oskerine packages

Each package works on its own; together they cover a full sign-up test in an n8n workflow.

- [n8n-nodes-qa-toolkit](https://github.com/oskerine/n8n-nodes-qa-toolkit) — assert status, latency, JSON path and JSON Schema, diff responses and generate test data.
- [n8n-nodes-testrail](https://github.com/oskerine/n8n-nodes-testrail) — create runs from CI and submit test results in bulk.

## License

[MIT](LICENSE) © Al Tikhonou
