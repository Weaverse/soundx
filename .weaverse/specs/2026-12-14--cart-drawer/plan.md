# Implementation plan

## Implemented

1. Seed a request-scoped root Hydrogen provider with resolved cookie-owned cart data for no-JavaScript HTML. Both cart surfaces use the standard Hydrogen `/api/cart` handlers. PDP confirmation retains its short-lived SDK store and syncs through Standard Actions events.
2. Connect the root dialog to the real Shopify action and the header's progressive `/cart` anchor. The cart page and drawer share line, empty state, checkout, payment mark and discount chip rendering.
3. Add one bottom sheet layout for Note and Discount with inert background, two-layer Escape, native cart forms, and Visual Viewport sizing. Confirm note text after refreshing the session and require Shopify's settled applicability for discount success.
4. Add Cart theme settings for showing shipping progress and a USD threshold. The follow-up defaults are enabled and $200. Use settled subtotal cents and neutral checkout copy.
5. Use a transparent click catcher inside the drawer and the native modal backdrop outside it. Require the outside gesture to both start and end outside the sheet, restore editor-trigger focus, and keep the drawer open on the first click.
6. Add the opt-in Giftcard sheet and shared masked rows with scoped removal on the drawer and `/cart`. Sample Cart stays read-only. The root cart provider coordinates gift card requests and refreshes the Hydrogen store after confirmation.
7. Register `POST /api/cart/gift-cards` with Hydrogen. Require a same-origin JSON request and the current cart cookie. Compare applied IDs before and after calling Shopify and allowlist the outcome. Follow Pilot's registered handler in `app/.server/cart.ts` and `server.ts` at `21e920c0` and Aspen's cart fragment and masked summary in `app/.server/cart-gateway.ts` and `app/components/cart/cart-summary.tsx` at `049a7178`.
8. Use one inline feedback component between the field and submit button in all three sheets. Local validation keeps its existing copy. Settled mutation failures use localized generic messages, with an alert associated with the invalid field. Confirmed Apply keeps the originating sheet open, clears the submitted code if the shopper has not edited it, and displays one success status. Each keyed sheet owns its feedback.

## Design mapping

- [Desktop 1216:6467](https://www.figma.com/design/oJ1u6eu6ZPxP9FY3BFcipu/Theme-Electronics---Tech?node-id=1216-6467), tablet 1279:13105, and mobile 1279:13250. Right-aligned 480 px drawer on desktop and tablet, up to 380 px on mobile. Use a 20 px title, 24 px close icon, 6 px progress bar, 92 px images, compact quantity, and paired summary CTAs.
- Order Note 4034:59554 and Discount Code 4034:59561. Shared sheet uses 20 px inline padding and 16 px top corners. All three sheets use the Order Note feedback layout between the field and submit button. Note success and failure copy follow 4940:17363 and 4940:17367.
- [Giftcard 4034:59568](https://www.figma.com/design/oJ1u6eu6ZPxP9FY3BFcipu/Theme-Electronics---Tech?node-id=4034-59568&m=dev) uses the shared 480 × 159 px desktop sheet, 16 px block padding, 8 px gaps, a full-width 45 px field and 49 px primary Apply. The existing mobile drawer width and visual viewport limit apply.
- Drawer and sheet motion use 300 ms ease-in-out. Cart row exit uses the existing 220 ms motion. CTA color and border transitions use 400 ms ease-out. Reduced motion follows the shopper's preference.

## Verification

- Local focused checks cover USD currency and cent edges, settings validation, settled discount confirmation, and note normalization and failure.
- Production Chromium: compare 1728, 834, and 430 px with the corresponding
  Figma frames, exercise focus and a resized mobile visual viewport, and
  verify the native no-JavaScript cart fallback.
- Compare real Shopify cart, discount, note and checkout responses with
  deterministic fixtures when product prices or discount availability block
  a scenario. Distinguish checkout handoff from rates after address entry.
- Follow-up checks cover USD $171, $199.99, and $200 and the existing saved
  threshold override. The registered-handler fixture covers duplicate and
  invalid adds with empty errors, independent removal, same-suffix cards,
  stale IDs, overlapping mutations, and sanitized session-scoped errors.
- Browser acceptance verified click consumption, both Escape levels, focus on
  desktop and touch, pointer-drag protection, reduced motion, and an emulated
  short mobile viewport. The checkout rate itself was not verified.
- The fixture exercised confirmed additions and independent removal across
  reload and `/cart`. With live Shopify, the invalid code left the $26 cart
  unchanged and the response did not expose the input. No live test card or
  checkout transaction was created.
- Production Chromium with an isolated Storefront API fixture verified all six
  feedback outcomes against the original Note styling and accessibility roles.
  Required and duplicate validation, applied-code removal, and a response
  arriving after dismissal were exercised. On a 320 px touch viewport, a
  longer error wrapped without clipping the Apply button.

## Deferred

- Use the five existing cart payment marks. A separate Studio drawer preview,
  a second gift card Apply editor on `/cart`, and the account and content
  journeys are outside this change.

## Files touched

- Root and header: `src/app/layout.tsx`, `src/components/header/{connected,index}.tsx`,
  and the shared cart action glyphs in `src/components/icon.tsx`.
- Drawer: `src/components/cart/{cart-drawer.tsx,cart-drawer-editor.tsx,cart-drawer-state.ts,cart-drawer-trigger.ts,cart-drawer.css}`.
- Cart surfaces: `src/app/cart/{page,main-cart,cart-lines,cart-note,cart-discounts,cart-checkout,order-summary}.tsx`.
- Gift card rows: `src/components/cart/cart-gift-cards.tsx`.
- Shopify and theme: `src/lib/storefront/cart-paths.ts`, `src/lib/storefront/shopify/{cart.ts,cart-client.tsx,cart-gift-cards.ts}`, `src/proxy.ts`, `src/sections/main-product/add-to-bag.tsx`, `src/lib/i18n/static-content.ts`, and `src/lib/weaverse/settings/cart.ts`.
- Regression tests: `tests/{cart-drawer,cart-gift-cards}.test.ts`, `tests/fixtures/cart-gift-cards.mjs`, and the existing cart Studio and PDP cart fixtures.
