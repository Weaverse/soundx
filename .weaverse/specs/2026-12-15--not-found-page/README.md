# SoundX 404 page

- Status — Implemented; pending review
- Owner — SoundX storefront team
- Created — 2026-12-15
- Last Updated — 2026-12-15

## Original Prompt

[Issue #6 — Complete cart, customer account and content pages](https://github.com/Weaverse/SoundX/issues/6), task 3

> Implement the required Shopify content pages, blog/article templates, contact page and not-found experience. Keep Shopify content pages distinct from other page types.

## Approved scope

Use the existing theme layout for unmatched URLs and route-level `notFound()` calls. Keep the responsive header and footer, hide the announcement on this page, and link back to the homepage. Resolve Shopify redirects only on a missing URL or confirmed resource miss, with a local exception for the reserved admin path. Preserve existing API errors.

## Summary

The theme owns the 404 copy, layout and primary link. The presentation is shared by Next’s global and route-level boundaries; Next supplies `noindex`. No public route, Studio content, assets or Shopify records are required. An unmatched URL without a redirect returns HTTP 404. A resource miss after streaming starts can retain HTTP 200.
