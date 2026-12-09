# Work log

## 2026-12-08

- Installed Hydrogen `2026.10.4` and `@weaverse/hydrogen` `6.8.0`. Formatting, lint, and type/GraphQL checks passed. The initial test run passed 232 tests and failed the Main Collection fixture.
- Compared the installed URL parser with Hydrogen `2026.10.2` and reproduced the new category filter behavior. Updated the shared filter parser and extended the fixture to include a category in the incoming URL alongside supported filters.
- Formatting, lint, TypeScript, GraphQL validation, and all 233 tests passed. The default Turbopack build failed because its worker could not bind a port in this environment. The Webpack production build passed.
- The local production server returned `200` for both `HEAD` and `GET` on `/.well-known/ucp`, with `ucp.version` `2026-08-25`. The home, collections, Quietform product, search results, and cart API returned `200` in read-only HTTP checks. The deployed demo will be verified after release.
- Reproduced the user's failed build in the existing checkout. The default Turbopack build passed in clean copies of both `origin/main` and the upgrade. Moved the existing production output to a temporary backup, kept `.next/dev`, and ran `bun run build` successfully in the original checkout. Both UCP methods returned `200` from that Turbopack production build. The GET response reported `ucp.version` `2026-08-25`.
