# Implementation plan

1. Register `product-slider` and its namespaced children. Put the nested copy preset on Banner's schema so SDK Section Preview and Add section both materialize it. Keep instances keyed by Studio IDs.
2. Query one product per Product block on the server using the shared card fragment. Filter invalid products before rendering shopper slides. Only use the sample for a blank Product in Studio.
3. Reuse ProductCard, ProductRating, and Badge. Optional props preserve other sections' title, rating, and availability styles. Use the shared heading-level helper for the Banner and product titles.
4. Place one card per slide; follow the Image Hotspot gesture and animation behavior without changing that section. Keep the three design widths and use native pagination buttons, bounded swipe, and a reduced-motion rule.
5. Exercise SDK preset and storefront rendering, then verify the live Studio draft and clean up the temporary section without publishing.

## Verification

Test SDK Section Preview and storefront rendering. In Studio, check the preset, pick two products, reorder, save and reopen the draft, then restore the draft. At 1728, 834, and 430px, check geometry, controls, and variant updates. Run formatting, lint, typecheck, tests, build, and diff whitespace validation.

## Deferred

Product detail routes are outside this section's scope. Use the existing `/products/{handle}` convention when Shopify does not supply an online-store URL.

## Files touched

- `src/sections/product-slider/` — schema, Banner and Product blocks, loader, section renderer, and styles
- `src/components/ui/product-card.tsx` — optional shared card props
- `src/lib/storefront/shopify/collections.ts` — product card query
- `src/lib/i18n/static-content.ts` — theme-owned slider copy
- `src/lib/weaverse/{components,section-schemas,server-components}.ts` — registration
- `tests/product-slider.test.ts` and `tests/fixtures/weaverse-server.mjs` — SDK and renderer regression coverage

## Issue #5 implementation and verification

- Keep the Product Slider schemas and type IDs. Add Carousel to the root selector with a Pager default. Keep the Pager preset available on existing page types.
- Place Carousel header settings on the root and sale copy, CTA, and background settings on Banner. The root and Banner own these fields directly. The original Banner text blocks remain available in Pager and can be selected from the Studio outline while editing Carousel.
- Render the ordered Product blocks with native horizontal scroll snap, boundary-aware arrows, and horizontal Studio selection. Use a local fixture with at least five distinct Product block IDs, one discounted swatch variant, one regular product, a hidden product, and an unconfigured block.
- At 1728, 834, and 430px, check the whole-card counts, row geometry and header alignment, image-bottom arrows, fixed banner during track movement, no document overflow, and watch visibility. Use keyboard controls and touch swipe. Check reduced motion, both boundaries, and a list short enough to fit.
- In Studio, switch Pager to Carousel on a newly added section, edit blank and populated paths, reorder, select an offscreen or blank Product, and delete all children with legacy child IDs present. Check that preview samples stay within Studio and invalid or blank action URLs produce no storefront control.
- Run the repository format, lint, typecheck, test, build, and diff checks during OMP integration.

Files for this scope are `src/sections/product-slider/{action.tsx,banner.tsx,carousel.tsx,index.tsx,product-slider.css,product.tsx,schema.ts}`, `src/components/ui/product-card.tsx`, `src/lib/{i18n/static-content.ts,storefront/shopify/product-card.ts}`, `tests/product-slider.test.ts`, and these spec notes. OMP supplies the isolated watch at `public/sections/product-slider/time-limited-sale-watch.webp`.

## December 8 follow-up and OMP verification

- Check one nullable Collection setting on Carousel and preserve the shared PRODUCT assignment across two PDPs. Toggle back to Pager and check that its authored Product blocks, order, and Banner remain available. Verify Studio selection and the handling of hidden or deleted Banner items.
- Check the first 16 cards and the next two pages in Shopify's default order. Check request timing, GID deduplication, retained swatches, Best Seller and metafield ratings on an appended page, same-currency discounts, and sold-out items. At the loaded boundary, delay or fail the request and check the pending control, explicit retry, and requested one-card move after success. Change collection or layout, or revalidate the same source while the request is pending. Check that the rail starts at the beginning and that the old response has no effect.
- Check nodes `1181:14751`, `1236:10828`, and `1236:11577` at 1728, 834, and 430 px. Measure the 4/1/2 visible cards, tablet heading and row insets, mobile View all spacing and arrow position, and the header-to-rail gap on larger screens. Check keyboard navigation, touch scroll, reduced motion, and document width.
- Check the original SVG at `/sections/product-slider/time-limited-sale-gradient.svg`, including contrast at the actual heading and description positions. Check that a custom image covers the Banner with the authored overlay, then clear it and verify that a saved color, including beige, is restored. OMP owns the SVG, old watch removal, browser, and repository checks.

The browser fixture can be emitted with `bun tests/fixtures/product-slider-collection.mjs --emit-browser-fixture`. Mount `payload` through the SoundX `WeaversePage` with storefront styles. The current fixture uses the dedicated endpoint and cursor contract in the [Collection Showcase verification plan](../2026-12-08--collection-showcase/plan.md#chromium-verification-for-omp). Swap to `alternatePayload` for a different source, or remount the current composition with a fresh loader result for same-cursor revalidation.

Scope selectors to `[data-wv-type="product-slider"][data-layout="carousel"]`. Use `.soundx-product-slider-carousel-track`, `[data-direction="next"]`, `[data-direction="previous"]`, `[data-product-id]`, `[role="status"]`, `.soundx-product-slider-view-all`, and `[data-wv-type="product-slider--banner"]` with its `data-background` setting. Within a card, the swatch button is named `Carbon` in the fixture. The SDK root fixture ID is `sale-root`.

Files for the follow-up are `src/sections/product-slider/`, the collection query and card formatter in `src/lib/storefront/shopify/`, `src/lib/weaverse/server-components.ts`, `src/lib/i18n/static-content.ts`, `tests/product-slider.test.ts`, and the Weaverse server and product slider collection fixtures.
