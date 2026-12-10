# Work log

## 2026-12-10

- Added Product JSON-LD and social metadata from the existing Shopify product data. Added `rel="ucp"` to the homepage response.
- Checked the development server and a local production build with `AgentReadyBot`. Also checked that the development server put the Open Graph and Twitter Card tags in `<head>` for `Twitterbot`.

| Check | Result | Evidence |
| --- | --- | --- |
| Formatting | Passed | `bun run format:check` passed after formatting the two changed code files. |
| Lint and types | Passed | `bun run lint` and `bun run typecheck` passed, including GraphQL validation. |
| Test suite | Passed | `bun run test` passed all 234 tests. |
| Build and whitespace | Passed | `bun run build` and `git diff --check` passed. |
| In-stock variant | Passed locally | Pulse Mini returned Product JSON-LD with USD 67 and `InStock`, plus all eight Open Graph and Twitter Card tags. |
| Sold-out variant | Passed locally | Quietform Pearl with a two-year warranty returned Product JSON-LD with USD 199 and `OutOfStock`, plus all eight metadata tags. |
| UCP discovery | Passed locally | The homepage returned `Link: </.well-known/ucp>; rel="ucp"`. The profile endpoint returned HTTP 200 and version `2026-08-25`. |
| Agent Ready grade | Pending | Rescan the public demo after deployment and record the report on issue #36. |
