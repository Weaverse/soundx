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
