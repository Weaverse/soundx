# Plan

1. Use the existing Shopify buyer-identity mutation and its returned line quantities to reconcile the old and new cart. Keep money in the normal Shopify cart read. Show zero-quantity rows with a product link and Remove, plus notices for reduced or removed lines after the market navigation. Do not silently restore quantities. Test both checkout surfaces, including market and gift-card pending state.
2. Contain Comparison's absolutely positioned accessible labels inside its horizontal scrollport. Allow whole current and compare-at prices to flow into separate lines in the cart drawer. Verify 430, 834 and 1728 CSS px.
3. Use the existing Next link navigation for predictive product results: close the Search dialog and hand focus to the matching product main landmark once it streams in. Do not change Escape or modifier-click. Keep the Add to Bag button in the tab flow while announcing pending and rejecting duplicate submissions. Verify success, a controlled transport error, and repeat activation.
4. Compare cold-browser mobile Lighthouse medians on Home, Headphones, and Voyage 45. Record lab conditions and remain explicit about storefront password / live checkout limits.

## Files touched

- `src/app/api/locale/route.ts`, `src/components/market/market-picker.tsx`, `src/components/market/market-provider.tsx`, `src/lib/storefront/market-selection.ts`, `src/lib/storefront/shopify/cart.ts`, `src/lib/i18n/static-content.ts`
- `src/app/cart/cart-checkout.tsx`, `src/app/cart/cart-lines.tsx`, `src/components/cart/cart-drawer.css`, `src/sections/comparison/comparison.css`
- `src/components/header/search-drawer.tsx`, `src/components/header/search-product.tsx`, `src/app/products/[handle]/page.tsx`, `src/sections/main-product/add-to-bag.tsx`
- `tests/fixtures/main-product-cart.mjs`, `tests/fixtures/cart-gift-cards.mjs`, `tests/fixtures/cart-studio.mjs`

## Deferred

Hosted checkout summary verification needs authorized access through the store password.

## Performance follow-up

1. Resolve the Home hero from published Weaverse child order. Share picture
   rendering across the PNGs seen in the waterfall; preserve mobile art
   direction and load unvisited slides only on demand.
2. Size the collection hero against its authored layout and the theme page
   width. Suspend only the storefront navigation rail while its directory
   loads. Keep the complete canvas in Design Mode and section preview.
3. Share the PDP preload URL with the rendered gallery image. Wait for
   Shopify product selection and authored gallery visibility, but not reviews,
   similar products, demo data, or the directory. Leave `loading.tsx` intact.
4. Compare three Lighthouse runs per route under the same mobile settings.
   Check request timing, selected candidates, bytes, and direct and client
   navigation skeletons separately from the simulated LCP score.
