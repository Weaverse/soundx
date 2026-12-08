# Work log

## 2026-12-08

- Confirmed the `feat/product-detail-page` branch. Read the approved Figma and gradient handoffs and the installed Weaverse and Next.js contracts.
- Implemented the separate PRODUCT-body schema and Banner child, and reused the saved Carousel rendering and data paths. Retained existing authored layouts and removed Carousel selection from Add Section's Product Slider settings.
- Added SDK regressions for placement eligibility, owned Banner HTML and deletion, first and subsequent listing data, card badges, legacy layouts, and revalidation.
- Reviewed the focused diff and ran targeted Biome formatting. OMP owns the local WebP, contrast measurements, browser verification and repository checks. Live Studio editing remains unverified.

- Read-only Figma inspection confirmed Banner Item nodes `1181:14770`, `1236:10837`, and `1236:11586` carry a native diamond fill, not a separate layer. The background-only raster uses the isolated native stops and inverse transform without SVG seams. Chromium showed no diagonal joins at 1728/834/430 px.
- Chromium measured 4/1/2 full cards, a 20 px gap, and 362.66 × 364.66 / 546.67 × 364.66 / 382 × 289 px banners. The minimum heading/description contrast was 6.77/6.82, 6.84/6.69, and 6.60/6.85:1 respectively, using the 45% theme Media overlay and text line bounds. A long test Banner grew to 685.48 px on mobile. Merchant image cover, clipping, explicit 0%, and Banner deletion were verified.
- The 37-product browser fixture appended 16 → 31 → 37 after a 502 and retry with URL, scroll, and swatches preserved. All 19 tagged products received Best Seller when enabled; the disabled layout showed none. Both saved Product Slider layouts rendered, and Pager switched to the second saved pick. Local SDK revalidation for Collection Showcase returned the three products from a replacement collection. The live Headphones collection supplied the same eight ordered products on the local Quietform and Pulse Mini PDPs; their composition was a fixture. No live Studio draft was edited.

- Verified native touch swipe and keyboard Next/Previous on tablet and mobile. Final `format:check`, `lint`, TypeScript and GraphQL `typecheck`, all 231 tests, production `build`, and `git diff --check` passed.

## 2026-12-08 — Global badge-first order

- Added cached collection membership scanning, bounded card hydration, and a Showcase-specific cursor route. The shared Carousel selects the matching initial window and append cursor from the SDK badge label. Added regression cases for 43 products, more than 16 tagged, an overlapping source GID, retries, blank translations, collection fallbacks and the saved Pager.
- Formatted the touched source and fixtures. OMP owns fixture execution, browser comparisons, integrated checks and confirmation of the cache and Studio behavior.

- Chromium verified collection-wide ordering across three simulated Shopify cursor pages. The first group began 4, 19, 21, 33 with badges enabled, and 1, 2, 3, 4 with either the switch off or an empty translation. Both ranking and Shopify order loaded 16 → 32 → 37 distinct items with the PDP URL and scroll position unchanged.
- A 502 retained the first 16 cards and a keyboard retry resumed using the same cursor. An expired snapshot (409) retains those cards but removes the unusable append cursor and explains that refreshing the PDP is required; this avoids mixing two collection snapshots.
- Format, lint, TypeScript and GraphQL, all 231 tests, the production build, and `git diff --check` passed. The 37-product and failure cases use isolated HTTP fixtures, not a live Shopify collection or a live Studio change.

## 2026-12-08 — Showcase product-card hover and release checks

- The implementation owner confirmed Studio editing and publication. The follow-up does not change saved section content or publish anything.
- Scoped alternate card images to Collection Showcase. The existing ProductCard crossfade is used without additional Shopify queries or schema settings: it selects a distinct photo from the matching Finish gallery, or from catalog images on products without Finish choices. A card without an eligible alternate uses the existing image zoom. The Banner, Pager and legacy Carousel are unchanged.
- On the production candidate in Chromium, live Focus 40 changed from Obsidian angle 01 to angle 02 on hover and keyboard focus. Selecting Porcelain used Porcelain angles 01/02. The card dimensions and PDP link remained unchanged. The fade is 500 ms ease-out, disabled under reduced motion. Tablet and mobile taps navigated directly to the PDP.
- The SDK fixture covers the single-photo fallback and both saved Product Slider layouts. The scoped release candidate passed format, lint, TypeScript/GraphQL, 231 tests, production build, and `git diff --check`.
