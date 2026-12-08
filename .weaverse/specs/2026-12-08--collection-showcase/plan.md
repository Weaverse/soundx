# Implementation and verification

## Implemented

- Register the Collection Showcase root and single owned Banner in the client registry and shared server schemas. Restrict new section insertion to the PRODUCT body. Preserve outer DOM identity and authored hiding or removal, including empty child lists with stale legacy IDs.
- Share the existing Carousel presentation, Banner, track, card and server loader with saved Product Slider Carousels. Remove the Product Slider layout picker. Keep the saved Carousel's existing inspector settings and the Pager preset.
- Keep the collection reader and pagination contract. Reuse the first-page limit, default Shopify order, cursor checks, append dedupe, retry and abort handling, and Studio picker revalidation.
- Apply the theme Media overlay over the default gradient with 45% opacity when no numeric value is supplied. Render art with Next Image fill: stretch the default fill to match Figma and use cover for merchant images. Keep copy above the overlay and preserve merchant-provided content and appearance.
- Add the Show badges switch for Showcase and saved Carousel cards. Use the normalized Best Seller tag for all loaded pages.

## Verification

- SDK regression coverage checks registered eligibility, both section types and presets, Banner identity and authored settings, no resurrection after deletion, badge visibility on the first and merged endpoint pages, both saved layouts, loader revalidation and cursor behavior.
- Compare Chromium captures at the three reference widths, exercise long content and the CTA, measure contrast on the untouched theme, and verify track scroll, retry, appended badges, and URL/scroll retention.
- Confirm live Studio insertion, selection, edit, and hide/delete behavior when available. Local SDK fixtures cover registration, removal and picker revalidation.

## Deferred

Quick actions and Compare are outside this issue increment. Live Studio migration is manual.

## Files touched

- `src/sections/collection-showcase/{index.tsx,schema.ts}`
- `src/sections/product-slider/{index.tsx,loader.ts,banner.tsx,product.tsx,schema.ts,product-slider.css}`
- `public/sections/collection-showcase/banner-diamond.webp` (replaces the old four-piece SVG)
- `src/lib/weaverse/{components.ts,section-schemas.ts,server-components.ts}`
- `tests/product-slider.test.ts` and `tests/fixtures/{product-slider-collection.mjs,weaverse-server.mjs}`
- This spec and a cross-reference in the Product Slider spec


## Badge-first ordering follow-up

- Scan `CollectionShowcaseIndex(handle, first: 250, after)` using Shopify's default collection order, with only IDs, tags, and page info. Keep the first occurrence of each GID. Partition globally before slicing. Cache the index by storefront credentials fingerprint, US/EN market, and collection handle, with a 60 second revalidation interval and a 300 second expiry.
- Both Showcase and saved Product Slider Carousels receive raw and ranked first windows. Hydrate the union of their first 16 IDs through `RecommendationCardNodes(ids)` in batches of at most 16. Subsequent requests hydrate their single window in cursor order. The shared SDK translation and Show badges setting select the window and label before rendering, including in Studio. A missing or failed collection keeps the authored header and banner, and an empty collection has no track.
- `GET /api/collection-showcase/[handle]?after=…` accepts only its own versioned cursor for that collection and order. Append deduplicates GIDs, tracks seen cursors, and resets/aborts on collection, loader snapshot, or ranking mode changes. A changed index after a cache refresh returns 409 and requires a refreshed PDP snapshot. A transient read failure uses the existing retry affordance. Catalog edits and cache expiry during an open session, multi-instance cache behavior, and live Studio interaction remain unverified.

### Chromium verification for OMP

1. Run `bun tests/fixtures/product-slider-collection.mjs --emit-browser-fixture`. Mount the returned `payload` through SoundX `WeaversePage` and `WeaverseRoot` with storefront styles in the browser harness. Use `alternatePayload` for a different collection. Intercept `/api/collection-showcase/sale?after=…` using the emitted `pages` map keyed by the request URL's `search` value. For an end-to-end server fixture, use `indexPages[String(after)]` as the `collection.products` connection and return the emitted `catalog[id]` records under `data.nodes` for `RecommendationCardNodes`. The same products seed the baseline's `CollectionProducts` connection in `saleOrder`.
2. Scope to `[data-wv-type="collection-showcase"]`, or `[data-wv-type="product-slider"][data-layout="carousel"]` for a saved Carousel. Read IDs from `.soundx-product-slider-carousel-track > [data-product-id]`. Capture the same widths, order state, and scroll position for baseline and updated screenshots. Before hydration and after, expect the first 16 to match `rankedOrder` with badges on, or `saleOrder` with badges off or a blank label. At the boundary use `[data-direction="next"]`, confirm 16 → 32 → 43 IDs, and check that the browser URL stays on the PDP. Keyboard, touch, and retry exercise the existing controls. Return a single 502, then succeed using the same cursor. Watch `[role="status"]` and the cursor mode.
3. Pause a ranked request, set `sale-root`'s `showBadges` to false using the SDK item settings, then let the delayed response settle. Repeat by setting `translationStore.setOverrides({ "productSlider.bestSeller": "" })` with the switch on. Verify the raw first 16 and raw cursor, and that the old request cannot append. Repeat for a different source and same-source revalidation. Use a nonempty override such as `Top pick` to check badge text. The fixture's product 19 links to `/products/sale-19?variant=19#specs`; selecting its Pearl swatch should change Out of stock to quantity 9 and mark Pearl pressed.
4. Check missing, empty, unconfigured, saved Carousel and Pager. The fixture covers those SDK paths, and the old Main Collection endpoint follows its existing contract.

Files for this follow-up are `src/lib/storefront/recommendation-badge.ts`, `src/lib/storefront/shopify/{collection-showcase,recommendation-card-query}.ts`, `src/app/api/collection-showcase/[handle]/route.ts`, `src/sections/use-recommendation-badge.ts`, `src/sections/product-slider/{loader,index,carousel,pagination,product}.*`, and `tests/fixtures/product-slider-collection.mjs`.

## Product card image follow-up

- Switch to the alternate image through the existing ProductCard hover and focus behavior. Keep the base image and use the active variant's gallery after a Finish selection. Do not modify banner media, add a Studio setting, or change saved Product Slider layouts.
- Verify a distinct secondary photo, a swatch change, and the single-image fallback. Compare hover, keyboard focus, and reduced motion on a running PDP.
