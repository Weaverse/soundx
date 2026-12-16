# Implementation plan

## Implemented

1. Keep the request-time `/cart` read and the existing `/api/cart` proxy wiring. Add the same allocation fragment to the SDK's read and mutation operations.
2. Compose the fixed page heading, CartItems, and OrderSummary. Use the shared theme width and radii. At 1728px and the default 1400px page width, the desktop panels target 968px and 400px with a 32px gap. Starting at 1024px, the summary column can shrink to 320px to leave room for the item controls. At 768–1023px the items panel reaches the viewport edges, and the summary centers at a maximum width of 400px. Below 768px both panels have 20px side gutters. Stacked layouts use a 40px gap. The page reserves 40px after the panel area.
3. Keep one line form per Shopify line ID. Use variant images and options, product links, interactive quantity with a hidden set submitter, and an underlined remove control. Render Shopify unit, compare-at, line total, subtotal and total values through Hydrogen.
4. Keep native discount apply and remove forms. Pair Shopify allocations with applicability by case-insensitive code. Display each provided allocation once and retain status when Shopify omits allocations.
5. Use the native note form with a controlled draft, confirmed-note display, pending feedback, accessible errors, and no-op handling when the draft matches the saved note. Allow drafting the next edit while a save is pending.
6. Add Cart Theme Settings with Compact/Default/Spacious desktop padding of 16/28/48px, zero outer panel padding at smaller widths, empty cart copy and link, and three enabled-by-default summary controls. Continue shopping defaults to `/collections`.
7. Load the Cart composition by `CUSTOM` pathname and give it the SDK route handle `cart`. Share the Studio query allowlist with Search and seed the existing theme root using proxy-forwarded canvas identity. Keep authored visibility, deletion, and explicit empty children on both canvases.
8. Place the authored composition after the fixed panels and before the footer, including when React streams the two surfaces separately with JavaScript disabled. Isolate composition renderer failures.
9. Enable Collection Showcase for the Cart body. Preserve the shared slider navigation and cursor behavior; scope 4/3/2 visible cards to Cart only.

10. Replace the earlier Studio sample summary with a design-mode-only, keyboard-accessible Empty cart and Sample cart control. A populated cart starts live with both buttons unpressed. When the cart is empty or its read fails, design mode starts on Sample cart. The storefront retains its existing empty and cart-read error states.
11. Derive both panels from the selected preview. Share the item panel and row markup, reuse the real empty message and link, and share Order Summary. Keep the sample lines and totals in a typed display dataset. Disable sample mutation controls and honor the existing discount, note, and payment mark settings.
12. Share the PDP stepper's 200 ms motion and focus-at-bounds behavior through `QuantityInput`. Preserve Hydrogen's native submit path. Reuse existing Button and field transitions for cart controls and the shared accent-link transition for product names.

## Verification

- Focused fixture covers actual Hydrogen cart operations, form redirects, cookie isolation, generated mutation/read shapes, the missing-allocation response, note rejection and reload, initial markup, and settings overrides.
- The Cart Studio fixture exercises the actual Next SDK loader and renderer with synthetic upstream data, including request identity, the design fallback, section preview, published/deleted/empty items, sample gating and settings, shared empty panel markup, sample line and order totals, disabled controls, live form and checkout markup, streamed panel order, and failure isolation.
- OMP owns keyboard activation, switching both panels, reload behavior, checking requests during preview, desktop/tablet/mobile screenshots, responsive measurements, narrow and long-content layout, browser interaction states, no-JavaScript flows, live checkout and Studio settings, and full repository checks.
- Browser probes: `[data-main-cart]`, `[data-cart-items]`, `[data-cart-line]`, `[data-cart-quantity]`, `[data-cart-unit-price]`, `[data-cart-line-total]`, `[data-cart-summary]`, `[data-cart-prices]`, `[data-cart-discount-chip]`, `[data-cart-note]`, `[data-cart-saved-note]`, `[data-cart-checkout]`, `[data-cart-payment-marks]`, `[data-cart-empty]`, and `[data-cart-state]`.

## Deferred work

- Drawer and gift cards remain outside the Main Cart handoff.
- Shopify determines available payment methods at checkout.
- The supplied review identifies hover states for Input, Apply, and Checkout. The implementation uses SoundX's existing shared control states. Runtime comparison remains for OMP.

## Files touched

- `src/app/cart/{page,main-cart,cart-lines,order-summary,cart-note,cart-discounts,cart-checkout}.tsx`
- `src/app/cart/{main-cart.css,cart-money.ts}`
- `src/lib/storefront/shopify/cart.ts`
- `src/lib/weaverse/settings/cart.ts`
- `src/lib/weaverse/theme-schema.ts`
- `src/lib/i18n/static-content.ts`
- `public/icons/payments/apple-pay.svg`
- `tests/fixtures/main-product-cart.mjs`
- Studio follow-up: `src/app/cart/{cart-example,composition-boundary}.tsx`, `src/app/{layout,search/page}.tsx`, `src/proxy.ts`, `src/lib/storefront/search-browse-url.ts`, `src/lib/weaverse/{main.tsx,server.ts,studio-params.ts}`, `src/sections/collection-showcase/{index.tsx,schema.ts}`, `src/sections/product-slider/product-slider.css`, `tests/{cart-studio.test.ts,fixtures/cart-studio.mjs,fixtures/theme-layout.mjs}`
- Empty/Sample preview follow-up: `src/app/cart/{page,main-cart,cart-lines,order-summary}.tsx`, `src/app/cart/cart-sample.ts` (replaces `cart-example.tsx`), `src/lib/i18n/static-content.ts`, and `tests/fixtures/cart-studio.mjs`.
- Cart motion follow-up: `AGENTS.md`, `src/app/cart/{cart-lines,cart-note,order-summary}.tsx`, `src/components/ui/{quantity-input,button}.tsx`, `src/sections/main-product/add-to-bag.tsx`, `src/sections/featured-product/purchase.tsx`, and the shared link utility used by Search and Cart.
- Delivery note uses the PDP's native disclosure motion: 220 ms ease-out for the editor opening and closing, including the read-only Studio sample. Reduced-motion and browsers without native disclosure transitions switch immediately.
- The live and sample carts share the Delivery Note disclosure: a full-width underlined label and the Discount code's right arrow. The label stays the same after saving. Note persistence and sample restrictions are unchanged.
- Cart removal follow-up: `src/components/cart/cart-line-motion.{tsx,css}` retains outgoing rows by Shopify line ID and collapses them over 220 ms. `/cart` keeps using the native Hydrogen form, restores rolled-back rows, moves focus outside the outgoing row, and waits for the exit before showing Empty cart. The row component and its presence hook are reusable by Cart Drawer; no drawer behavior changes in this follow-up.
- Aspen follow-up: `src/app/cart/{cart-lines,cart-note}.tsx` centers the empty copy and existing CTA across the cart grid, while leaving authored Collection Showcase placement under `/cart` unchanged. Delivery Note rotates the shared arrow 90° while open using the existing collapse timing.
- Delivery Note now uses the 16 px Aspen `caret-right` silhouette (`049a7178`, `public/assets/cart/caret-right.svg`) through SoundX's shared Icon. Its rotation and timing remain unchanged. Discount code retains the original arrow.
- Empty cart uses the same Theme Settings Background and responsive corner radii as the populated Cart Items panel. It still spans the full cart grid, with unchanged centered copy and CTA.
- `.weaverse/specs/2026-12-10--main-cart/{README,plan,work-logs}.md`
- Cart Empty design follow-up: `src/app/cart/{page,main-cart,cart-lines}.tsx`,
  `src/app/cart/main-cart.css`, `src/lib/i18n/static-content.ts`, and
  `tests/fixtures/cart-studio.mjs`. Measure the live empty state at the three
  Figma widths and run the fixture for merchant overrides and Studio preview.

## PR #50 gift card checkout review

- Include the gift card provider's pending state in the shared Checkout guard. Keep Checkout disabled while the gift card request and the subsequent Hydrogen cart refresh are in progress.
- Exercise both cart surfaces in the regression fixture. In a local browser, hold the gift card response and cart refresh independently, then attempt checkout before and after settlement.
- Files touched are `src/app/cart/cart-checkout.tsx`, `tests/cart-gift-cards.test.ts`, and `tests/fixtures/cart-gift-cards.mjs`.
