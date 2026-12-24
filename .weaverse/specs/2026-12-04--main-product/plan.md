# Main Product implementation

## Implemented

1. Resolve one Shopify product and its paged variants and image media. Preserve Shopify errors and route unknown products to Next's not-found boundary. Keep comparison reads independent.
2. Create a PRODUCT-only Weaverse section with shared schemas and the exact nested preset. Pass typed product data through the Next renderer. Honor explicit empty children even when a legacy child list survives.
3. Compose the responsive gallery, breadcrumbs, information, and purchase blocks. Use native scroll snapping and a modal dialog. Gallery controls use the 300 ms ease-out inset outline. Thumbnail, option, and add-button transitions use 400 ms ease-out. Reduced motion disables those transitions and scrolls the track instantly. Description uses native disclosure with no animation.
4. Register Hydrogen cart handlers at the existing proxy. The PDP loads the Standard Actions module locally to the purchase block and uses the SDK cart form store. The cart endpoint uses the request-scoped public Storefront client. The catalog's private read client continues serving the other Hydrogen routes.

## Composition and preview

- Published PRODUCT requests render their saved composition, including empty pages. The SDK supplies a generated empty fallback for a missing assignment. The route renders no composition when the loader returns null. Design Mode retains the SDK's empty PRODUCT root so Studio can attach to it. Section Preview generates the nested preset from the registered schemas and uses real route data.
- Open `/products/<Shopify-handle>?isPreviewMode=true&sectionType=main-product`. Append `&Finish=Pearl&Warranty=2+years` for Quietform's shared-image scenario. The configured published PRODUCT composition has the legacy `product-information` block but not `main-product`. Add Main Product on the intended PRODUCT template to verify the normal storefront and Studio editing flows.
- Inspect `[data-wv-type="main-product"]`, `[data-wv-type="mp--gallery"]`, `[data-wv-type="mp--details"]`, `[data-wv-type="mp--variant-picker"]`, `[data-wv-type="mp--add-to-bag"]`, and `[data-cart-feedback]`. At 1728, 834, and 430 px verify image dimensions, arrow placement, thumbnail scrolling, Info before Purchase, and the quantity/button layout. Test track arrows, touch swiping, zoom keyboard controls and focus return, Description, option navigation without scroll reset, and Shopify cart confirmation using a fresh cookie session. The streamed production page's behavior with JavaScript disabled remains unverified.

## Deferred

Cart drawer and full cart page, Shop Pay, Specifications, and Similar Products are outside this milestone. For Similar Products, use the main collection first, then matching product type. Default to eight results and allow four through ten. No placeholder blocks are registered for deferred work.

## Files touched

- Product route and catalog: `src/app/products/[handle]/page.tsx`, `src/lib/storefront/shopify/products.ts`, `src/lib/storefront/shopify/product-detail.ts`.
- Studio integration: `src/lib/weaverse/components.ts`, `src/lib/weaverse/main.tsx`, `src/lib/weaverse/page.tsx`, `src/lib/weaverse/section-schemas.ts`, `src/lib/weaverse/server.ts`.
- Presentation: `src/sections/main-product/{schema.ts,index.tsx,context.ts,blocks.tsx,gallery.tsx,add-to-bag.tsx,main-product.css}`, `src/lib/i18n/static-content.ts`.
- Shared gallery navigation: `src/sections/gallery-track.ts`, `src/sections/featured-product/product-gallery.tsx`.
- Cart handler and public configuration: `src/proxy.ts`, `src/lib/storefront/shopify/env.ts`.
- Focused tests and registered-schema fixture: `tests/main-product.test.ts`, `tests/fixtures/main-product-cart.mjs`, `tests/fixtures/weaverse-server.mjs`.


## December 8 Similar Products follow-up

- Opt in only from Similar Products to seven shared subgrid rows for media, vendor, title, rating, price, swatches, and availability. Give the title two line heights and clamp its visual text while preserving the full heading and image-link name. Keep absent content absent. The original carousel widths, navigation, card links and swatch interactions still apply.
- Scan `SimilarProductSource(handle)` and `SimilarProducts(query, first: 250, after)`. The candidate query returns IDs and tags in Shopify ID order. Keep shared-tag eligibility, exclude the current product, and take the first occurrence of eligible IDs. Stop when 12 tagged results are known or the connection ends. Hydrate and serialize only the union of raw and badge-first top 12 (at most 24 distinct cards) through `RecommendationCardNodes(ids)`. The authored 10–12 limit applies after the client chooses the raw or ranked order from the resolved badge label.
- Run `bun tests/fixtures/similar-products.mjs --emit-browser-fixture` in the OMP verification pass. Mount the emitted `similarProducts` in `WeaversePage`'s `dataContext` with a valid PDP fixture and Main Product SDK preset. For a mocked Shopify transport, return `source` under `data.product`, `candidatePages[String(after)]` under `data.products`, and records from `catalog` under `data.nodes` for card GIDs. IDs 19 and 20 must move into the first 12 recommendations, with 18 ineligible. Use badges off for side-by-side baseline layout captures.
- At 1728, 834 and 430 px, compare `.soundx-mp-similar-track > .soundx-mp-similar-slide` using each slide's top as the origin. Measure top offsets of present `[data-card-slot]` elements for media, vendor, title, price, swatches, and availability, including offscreen cards after scrolling. Use the same semantic elements in the baseline, which lacks the attributes. Compare short and clamped titles (IDs 3 and 19 are long), missing decoration, wrapped prices, ratings and swatches. Verify that Swatch Finish 2 on a long-title card changes availability, keyboard focus remains visible, media and details links retain their accessible name, and another ProductCard surface has its previous layout.
- Updated files for this follow-up are `src/components/ui/product-card.tsx`, `src/sections/main-product/{main-product.css,similar-products.tsx}`, `src/lib/storefront/shopify/{similar-products,recommendation-card-query}.ts`, shared badge helpers, and `tests/{main-product.test.ts,fixtures/similar-products.mjs}`.
- OMP owns Chromium comparisons and integrated `bun run format:check`, `bun run lint`, `bun run typecheck` (including `bun run check:graphql`), `bun run test`, `bun run build`, and `git diff --check`. Focused entry points are `bun test tests/main-product.test.ts tests/product-slider.test.ts`. Live Studio editing and catalog behavior are pending.

## PR #44 review corrections

- [Variant picker finding](https://github.com/Weaverse/soundx/pull/44#discussion_r4835993936): keep exact variant links even when the variant is sold out. If the current tuple cannot be formed, only picker links may select an existing variant with the clicked value, preferring an available match. Serialize the complete target tuple and preserve unrelated URL parameters.
- [Optional inventory finding](https://github.com/Weaverse/soundx/pull/44#discussion_r4835993945): accept usable PDP and variant-page responses with a nullable `quantityAvailable` field error. Keep missing required data and other errors fatal. Unknown stock counts remain uncapped in the quantity control; Shopify validates the submitted quantity.
- Verify disconnected option combinations and exact sold-out precedence in the PDP resolver. Exercise the initial query and a later variant page through mocked Shopify transport, including missing data and required-field failures.

## Issue #7 market context follow-up

- Apply the Storefront client's country and language consistently to `ProductDetail`, `ProductDetailVariants`, and `ProductDetailMedia` through `@inContext`. Market selection at the product route belongs to the next localization step.
- Verify that the initial request and both pagination requests carry the same context, and that the two later requests still carry their pagination cursor.
- Files touched are `src/lib/storefront/shopify/products.ts` and `tests/fixtures/product-detail-inventory.mjs`.


## Phase 1 Shop Pay follow-up

- Register an optional Shop Pay leaf under Purchase. The new preset puts it after Quantity + Add to Bag and defaults its visibility switch to off. Existing authored templates can add the leaf from Studio. Reordering or removing it leaves the existing purchase blocks intact.
- Use the Purchase group's variant/quantity state and Add to Bag availability and pending state. Generate the single-variant checkout permalink with the Hydrogen helper. Keep the visual spacing at 16 px when Shop Pay follows Add to Bag.
- Verify both registries, placement, switch, authored order and removal with the Main Product SDK renderer. The hosted checkout and Studio Inspector need the configured review deployment.
