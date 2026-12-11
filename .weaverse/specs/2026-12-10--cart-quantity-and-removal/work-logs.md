# Work log

## 2026-12-10

- Implemented the cart quantity and remove demo on `feat/storefront-journeys`.
- Verified live Shopify behavior through the cart page in a separate browser
  test session. Two rapid increases followed by a decrease changed the
  quantity from one to two, and the result survived reload. Enter committed
  a typed quantity. With Pulse Mini in both Porcelain and Obsidian, the
  Porcelain quantity changed independently. Removing Porcelain preserved
  Obsidian at quantity one on reload. Removing the last variant showed the
  empty state.
- Put the update message below the controls after seeing that a status
  inserted above the list moved the buttons during rapid clicks.
- Passed format, lint, TypeScript and GraphQL checks, all 234 tests,
  the production build, and `git diff --check`.
- The browser checks used JavaScript. The no-JavaScript form path and
  design parity are still pending.

## 2026-12-10 — Discounts and checkout handoff

- Implemented discount application and removal through `useCartForm`.
  Compared Pilot `21e920c0` (`app/components/cart/cart-summary-actions.tsx`
  and `app/components/cart/cart-summary.tsx`) for the cart forms and pending
  behavior, and Forward `65900ed`
  (`src/app/[locale]/cart/shopify-cart-view.tsx`) for the direct checkout link.
- Verified on localhost with a live Shopify cart that blank whitespace is
  rejected, an unknown code shows Shopify's error, a case-insensitive
  duplicate is rejected, and removal persists after reload. The checkout
  handoff reached the Shopify storefront password page. The Shopify Admin
  login prevented confirming an active discount code for a live success test.
- The synthetic Shopify fixture verifies SSR for applicable and ineligible
  codes and the exact checkout URL. It also covers native discount form
  submissions and removal that preserves another code.
- Passed format, lint, TypeScript and GraphQL checks, all 234 tests,
  the production build, and `git diff --check`.
