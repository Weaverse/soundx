# Implementation

1. Register the parent and two child schemas through the shared schema list and client render registry. Use a flat preset with one of each child.
2. Read and normalize the first Shopify products in the collection route. Carry the pagination flag and query outcome through a typed React context.
3. Render the authored blocks and real Shopify cards. Reuse the existing card selection logic and keep the legacy grid presentation for older pages.
4. Add a real SDK renderer fixture and update the collection route query expectations in the adjacent fixtures.

## Verification

OMP will run the repository checks and browser QA. Check Studio selection, outline, child editing and removal, the standalone Section Preview, and the desktop, tablet and mobile measurements. Exercise swatch selection and keyboard navigation in the browser.

## Deferred work

The full filter UI, other filters, sort, shopper-facing pagination and product action behavior belong to later discovery work. All-products, search and locale URL behavior remain outside this slice.

The legacy fallback decision uses the loaded composition. In design mode a newly added Main Collection immediately hides the fallback. When a loaded composition already included the section, removing it in Studio requires a route reload to show the legacy fallback.

## Files touched

- `src/sections/main-collection/` contains the parent, Toolbar, Product Grid, shared schema, data context and scoped styles.
- `src/sections/collection/products.tsx` and `src/sections/collection/use-collection-card.ts` share card selection behavior.
- `src/components/catalog-grid.tsx` accepts the Main Collection card renderer and layout.
- `src/app/collections/[handle]/page.tsx`, `src/lib/storefront/shopify/collections.ts` and `src/lib/storefront/shopify/product-card.ts` supply the route data and normalize card fields.
- `src/lib/i18n/static-content.ts` supplies theme copy.
- `src/lib/weaverse/components.ts`, `src/lib/weaverse/section-schemas.ts`, `src/lib/weaverse/section-visibility.ts` and `src/lib/weaverse/page.tsx` connect the schemas, composition and route context.
- `tests/main-collection.test.ts` and the Main Collection, Collection Hero and Collection Navigation fixtures cover the integration.
- The Availability trial updates the collection detail route, its Shopify reader and query, and the Main Collection fixture.
- `.weaverse/specs/2026-12-01--main-collection/` records the slice.

## Issue #7 market context

- Resolve explicit `country` and `language` URL selections once when loading a collection slice. Share that resolver with the product detail route. Keep the configured default when the URL contains neither selection.
- Send the resolved locale to collection products, facets, technical filter keys, and counts. Partition the count cache by country and language. Resolve the locale again from the same URL for Load More.
- Carry the resolved locale into product card links and preserve Shopify's existing product query and fragment. Keep the listing query intact through filter, sort, and pagination links. Forward's `src/lib/storefront/data-source.ts` at `65900ed` is the reference for scoped reads and cache entries.
- The storefront selector and market context for other listing surfaces are subsequent work.
- This follow-up touches the collection page and pagination API route, the product route, the Shopify locale and collection readers and card formatter, and the Main Collection fixture.
