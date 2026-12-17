# Contributing

Thanks for helping! Issues and pull requests are welcome.

## Setup

~~~bash
npm install
npm run lint && npm run typecheck && npm test && npm run build
~~~

Run a local n8n with the node: `npm run dev`.

## Layout

| Path | What |
| --- | --- |
| `core/client.ts` | Mailosaur API client over an injected transport (no n8n imports) |
| `core/wait.ts` | Polling for **Wait For** (honours `x-ms-delay`) |
| `core/extract.ts` | Code and link extraction, with a registry of code extractors |
| `core/simplify.ts` | Simplified output (max 10 fields) |
| `nodes/Mailosaur/descriptions/` | UI parameters, one file per resource |
| `nodes/Mailosaur/actions/index.ts` | One handler per resource and operation |
| `credentials/` | The API key credential and its test |

## How to add an operation

1. Add the API call to `core/client.ts` and a unit test in `test/` with the fake transport.
2. Add the option (with an `action`) and its fields to `nodes/Mailosaur/descriptions/<resource>.ts`.
3. Add a handler under the same resource and operation name in `actions/index.ts`. Delete operations return `{ deleted: true }`.
4. Update the README table and `CHANGELOG.md`.

## How to add a code extractor

Register a `CodeExtractor` (`id`, `name`, `description`, `extract(message, options)`) with `codeExtractorRegistry` in `core/extract.ts`, add it to the order in `extract()`, and test it.

## Rules

- No runtime dependencies (n8n verified-node rule). Use `this.helpers.httpRequestWithAuthentication`.
- Wrap errors in `NodeApiError` / `NodeOperationError`.
- `npm run lint` must pass with no warnings.
- Use Conventional Commits (`feat:`, `fix:`, `docs:`).
