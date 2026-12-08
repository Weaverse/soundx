# Implementation plan

1. Upgrade both SDKs and update `bun.lock`.
2. Use the same category exclusion for Shopify facet controls and incoming URLs. Extend the collection fixture to verify the Shopify query receives only supported filters.
3. Run formatting, lint, types, GraphQL validation, tests, and the production build. Verify the UCP profile against the local production server.
4. Verify the deployed demo after the combined Agent Ready release.

## Deferred work

Sitemap, robots, policies, and agent instruction routes are tracked in issues #38–#40.

## Files touched

- `package.json` and `bun.lock` contain the SDK upgrades.
- `src/lib/storefront/collection-filters.ts` applies the filter scope.
- `tests/fixtures/main-collection.mjs` exercises category inputs from Shopify and the URL.
