# Work log

## 2026-12-04

- Reviewed the five homepage sections with Shopify product data. Confirmed that the local Product route accepts a handle and that Next Link is already used by the shared product card. Forward and Pilot also build same-origin product URLs from the catalog handle.
- Added one shared product path builder. Collection, Product Slider, and Image Hotspot use it through their shared card data. Comparison uses it for the title link, and Featured Product uses it for the product title and calls to action in both layouts.
- Read the real catalog for Collection grid and tabs, Comparison, both Featured Product layouts, Image Hotspot, and Product Slider. Each loader returned a same-origin product path. The published homepage rendered locally with product links and three sample destinations returned HTTP 200 with the expected handle. Studio and deployed verification were outside this local check.
- Formatting, lint, TypeScript and GraphQL, all 211 tests, and diff whitespace checks passed. The production build passed in a clean snapshot containing the updated source and tests.

## 2026-12-07

- Audited every shared ProductCard caller. Homepage Collection grid and tabs, Image Hotspot, and Product Slider already pass the local path for loaded Shopify products. Their Studio sample cards render without anchors.
- Updated Main Collection and the CatalogGrid default renderer to use each card’s internal PDP path. Collection, All Products, and Search Results use the Shopify handle for the path and preserve the query and hash from valid public URLs. Search uses Hydrogen’s tracking helper to set `q` and append all Shopify tracking parameters, including repeated keys. Removed the public destination field from formatted cards.
- The targeted suite passed all 24 tests across Main Collection, Search Results, Collection, Image Hotspot, Product Slider, and Search Suggestions. SSR assertions verify the image and title anchors, encoded query values, the hash, repeated tracking parameters, and links for products with missing or invalid public URLs. The diff whitespace check passed. Live Shopify navigation and full repository checks are pending parent verification.
- Verified the production build in Chromium with live Shopify products and the published PDP template. Clicking from Headphones, All Products, and Search Results opened Quietform, Pulse Mini, and Voyage 45 respectively. Search preserved `q`, `_pos`, `_sid`, and `_ss`. Selecting the Quietform Pearl swatch changed the card image and pressed state, but did not navigate or change the product link. Card action controls remained outside the anchors.
- The published local homepage did not include card sections, so a read-only Weaverse composition fixture exercised Collection grid and tabs, Product Slider, and Image Hotspot with live Shopify products. All four opened the correct published PDP. Native SDK Section Preview showed the unselected Product Slider placeholder without links. No Studio content was edited.
- Format, lint, typecheck/GraphQL, all 223 tests, production build, and `git diff --check` passed.
