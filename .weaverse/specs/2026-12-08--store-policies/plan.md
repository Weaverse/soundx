# Implementation plan

1. Verify all three policies are available through the Shopify Storefront API.
2. Read policy handles, titles, and HTML with the shared server-side Shopify client. Render the requested document and its page title at request time.
3. Include published policy URLs in the sitemap and keep the catalog available if the optional policy query fails.
4. Verify the routes and sitemap on a local production server. Recheck the public demo after the combined Agent Ready release.

## Deferred work

The agent instructions route is tracked in issue #40.

## Files touched

- `src/lib/storefront/shopify/policies.ts` reads the Shopify documents.
- `src/app/policies/[handle]/page.tsx` renders the sanitized document and metadata.
- `src/app/sitemap.ts` publishes the policy URLs alongside catalog URLs.
- `package.json` and `bun.lock` record the HTML sanitization dependency and its types.
