# Work log

## 2026-12-15 — Implementation

Reviewed the Claude handoff, supplied Figma frames and prototype data, installed Next 16.4.6 conventions and Hydrogen redirect implementation. Added the root fallback, local announcement rule, error strings, trusted URL forwarding and Shopify redirect handling. Added a fixture using the SDK with mocked Storefront responses for request eligibility, spoofing, query preservation, admin routing, misses and missing configuration.

Split route-level rendering from unmatched requests using Next’s `globalNotFound` convention. Next speculatively evaluates the root not-found slot on successful routes; leaving the Shopify call there caused unnecessary redirect queries. After the split, the production fixture logged no redirect queries for a valid collection index or a product query that failed upstream.

### Production check

- Live Shopify environment: unknown GET and HEAD returned HTTP 404; GET included `noindex`. `/admin` returned HTTP 301 to the shop Admin. `/collections` returned HTTP 200 without `noindex`.
- Live Shopify misses for product, collection, blog, article and policy displayed the custom 404 with `noindex`; their streamed responses retained HTTP 200. Existing route error behavior was kept.
- The live Storefront API exposed no custom redirect records to the token used. The fixture confirmed navigation to `/contact` for an old unmapped URL and a missing product, preserved repeated query params, and kept a working route ahead of a conflicting redirect. The redirect was delivered by streamed HTML rather than an HTTP 3xx: the old URL retained HTTP 404 and the already-streamed product retained HTTP 200. A failing redirect lookup still displayed the 404; a failing catalog query displayed the existing error UI.
- Chromium at 834, 640 and 430 px: 840 px content, H1 44/55, and button 133.14 × 49 px. Theme chrome and button radius remain merchant-controlled: the header measured 82 px vs Figma’s 76 px and the button radius 14 px vs 16 px. Tested wrapping at 360 px, hover at 400 ms, visible keyboard focus, mouse and touch navigation, and reduced motion.
- `format:check`, `lint`, `typecheck`, `test` (257 passed), `build` and `git diff --check` passed. No Shopify, Figma or Studio writes; no commit, push or publish.
