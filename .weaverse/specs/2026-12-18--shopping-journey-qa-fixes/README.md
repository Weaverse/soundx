# Shopping journey QA fixes

- **Status:** Implemented and locally verified for review; hosted checkout comparison is password-gated and mobile lab LCP remains above target.
- **Owner:** SoundX implementation owner (@HoangHuy1305HP)
- **Created:** 2026-12-18
- **Last Updated:** 2026-12-18

## Original Prompt

[Issue #7, Task 5](https://github.com/Weaverse/soundx/issues/7): test accessibility, responsive behavior, performance, and the end-to-end shopping journey, including repeated navigation, variant selection, cart mutations, and checkout handoff.

## Follow-up scope

Fix the observed loss of purchase eligibility after switching markets, mobile page overflow and split prices, and keyboard focus after predictive search or Add to Bag. Remeasure the same three production-mode routes. No provider changes, commit, push, deployment, store changes, or order placement.

## Summary

Compare Shopify's confirmed cart lines before and after changing the buyer market, identify affected lines, and never re-add items on switchback. Checkout requires positive confirmed quantity and still respects the existing pending, market, gift-card and URL guards. The cart surfaces share the same notices and checkout control. Comparison retains an internal scrollport, price tokens stay intact, and keyboard focus follows the search result or remains on a pending purchase control.

## Performance follow-up

Prioritize the first visible slide on the published Home page, and request
other slide images only when selected. Use responsive image candidates for
local PNGs on the measured path without changing authoring settings or crops.
On collection pages, stream the authored hero without waiting for the
navigation directory. On PDP, preload the selected variant's first gallery
image before optional section data resolves. Keep the route skeleton and the
existing Studio preview and storefront cache policies.
