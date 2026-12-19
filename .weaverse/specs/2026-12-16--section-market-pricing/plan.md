# Implementation and verification

1. Resolve the market through the existing Shopify localization lookup, using the cached public market directory for repeated section loads. Section loaders read the URL parameters already provided by the Weaverse request context.
2. Pass country and language to the Shopify client, with @inContext on the affected GraphQL operations. The PDP passes the same market to its route-owned Similar Products and specifications reads.
3. Keep the Showcase index and versioned cursor market-aware. Include the confirmed country and language in next-page URLs and validate them at the route handler before appending cards.
4. Exercise the normal SDK loading path, raw and ranked pagination, unsupported-language fallback, and rejection of cursors from another market. Verify configured sections against US/USD and VN/VND using the same product when it is published to both markets.

## Files touched

- Shopify localization, card formatting, product reads, and recommendation helpers in src/lib/storefront/shopify/
- Weaverse loaders for Collection, Comparison, Featured Product, Image Hotspot, and Product Slider under src/sections/
- PDP, PDP specification loader, and the Collection Showcase pagination route
- Collection Showcase SDK and pagination regression fixture

## Deferred work

Storewide navigation, unrelated catalog routes, and cart and checkout market synchronization have their own task scope.
