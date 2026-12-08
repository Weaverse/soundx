# Top Collection plan

1. Read Figma desktop `1181:13446`, tablet `1236:10804`, and mobile Collections `1236:11560` inside `1236:11423`. Preserve the 64 px heading gap, round collection images, and 6/4/2 items per page.
2. Reuse the SoundX Collection Navigation rail, tiles, and Shopify directory reader. Forward `65900ed` reads collections in its storefront data context. Pilot `21e920c0` consumes a route-supplied collection connection. Keep the Shopify data read in the SoundX server route.
3. Register the PRODUCT body section and its heading settings in the shared client/server schemas. Fetch the directory only when the authored section is visible, in its Section Preview, or in Design Mode where Studio may add it.
4. Verify the real collection links, edited and blank headings, the first and last rail pages, and the 1728, 834, and 430 px layouts. Check schema registration, formatting, lint, types, tests, and the production build.

## Deferred work

The merchant places the section in the saved PRODUCT template through Studio. The product route respects the existing template composition.

## Files touched

- `src/sections/top-collection/` and the reusable Collection Navigation rail
- Product route, gated collection directory read, and Weaverse registries
- Static content and focused section regression coverage
