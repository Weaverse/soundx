# Contact Us

- Status — Implemented and verified; saved Studio draft awaiting review
- Owner — SoundX storefront team
- Created — 2026-12-15
- Last Updated — 2026-12-15

## Original Prompt

[Issue #6 — Complete cart, customer account and content pages](https://github.com/Weaverse/SoundX/issues/6), task 3

> Implement the required Shopify content pages, blog/article templates, contact page and not-found experience. Keep Shopify content pages distinct from other page types.

## Approved scope

Serve the Weaverse CUSTOM handle `contact` at `/contact`. Reuse the theme header and footer, Page Heading, Highlight benefit cards and split Testimonials. Introduce a separate Contact Page Form with five fixed fields and a merchant-configured HTTPS delivery endpoint. Keep simulations explicit in Studio. Apply the 1400px cap to all desktop split testimonials and make the Contact responsive layout opt-in.

The agreed content routes for Issue #6 are the Weaverse CUSTOM pages `/about` and `/contact`. Provider selection, endpoint configuration and receipt verification belong to the subsequent third-party integrations task. The Contact section and its validation, preview and controlled failure states are part of Issue #6.

## Summary

The route renders the saved page tree. An absent assignment has no storefront composition outside Design Mode. The existing Contact assignment is `cmayyw62x1wx2r7ki8605mf4b` and draft `cmxof5wig0003gjmxjirmxuyj` was saved and reopened during implementation. The form reports acceptance after a successful webhook response and preserves the shopper's input if delivery is unavailable. See the [implementation plan](plan.md) and [work logs](work-logs.md).
