# Work log

## 2026-12-16

- Connected the catalog, Search results, predictive suggestions and internal
  navigation to the resolved Shopify locale. Added fixture coverage for Apply,
  Studio isolation, a rejected country update and read-only cart refresh.
- On the development store, the US and Vietnam markets had three shared available
  variants, all gift cards. Used one gift-card product in an isolated Chromium
  session. Apply retained quantity one and changed the amount from 50 USD to
  1,329,468 VND. The returned URL retained attribution and the fragment.
- The Checkout button handed off to Shopify, which redirected the isolated session
  to the store password page. An authorized storefront session is needed to verify
  the hosted checkout totals and item display.
- Verified that a Vietnam Search result opens the SoundX product route with the
  original search term, country and language. The Vietnam predictive response
  priced the same gift-card variant at 1,329,468 VND.
- Formatting, lint, TypeScript, GraphQL validation, all 266 tests, the Node.js
  24.14.1 production build and Git whitespace checks passed.
