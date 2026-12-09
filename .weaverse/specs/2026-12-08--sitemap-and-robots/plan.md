# Implementation plan

1. Define the public storefront origin and use it for the robots sitemap URL.
2. Fetch product handles through the existing Storefront client and collection handles through the existing directory loader. Paginate the catalog reads and cache the sitemap data on the server.
3. Generate the XML using the Next.js metadata route. Verify both responses and the sitemap links on a local production server.
4. Verify the demo after the combined Agent Ready release.

## Review follow-up

Defer the robots metadata until a request arrives. Test a production build without an origin and a build with an origin that differs from the runtime origin. In both cases compare the robots sitemap directive, sitemap entries, and both agent manifests after setting the runtime origin.

## Deferred work

Add policy links when issue #39 introduces the policy routes. Add content pages when the storefront serves them.

## Files touched

- `src/app/robots.ts` and `src/app/sitemap.ts` define the metadata routes.
- `src/lib/storefront/site.ts` resolves their public origin.
- `src/lib/storefront/shopify/sitemap.ts` reads the Shopify catalog.
- `.env.example` documents the optional storefront origin.
- `tests/robots-origin.test.ts` and its fixture exercise origin lookup after the request starts.
