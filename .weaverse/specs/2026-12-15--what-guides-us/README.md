# What guides us

- Status — Implemented and verified in the SDK fixture; About Us draft placement blocked
- Owner — SoundX storefront team
- Created — 2026-12-15
- Last Updated — 2026-12-15

## Original Prompt

[Issue #6 — Complete cart, customer account and content pages](https://github.com/Weaverse/SoundX/issues/6), task 3

> Implement the required Shopify content pages, blog/article templates, contact page and not-found experience. Keep Shopify content pages distinct from other page types.

## Approved scope

Extend the existing Highlight section for the About Us principles. Keep one Studio entry, the original preset, both existing layouts, the Heading block and the four-Benefit limit. The approved marker supplement makes Icon and Text available on each Benefit. Changing the marker preserves the saved icon, custom image, label and copy.

## Summary

The opt-in `principle-cards` layout renders static cards in authored order. Heading alignment applies to the shared header. The design default preserves existing layout alignment and aligns Principle headings left. The default heading is an H2 with responsive typography. Explicit H1–H6 choices use the existing theme styles.

The About instance belongs in authored page content. The existing `/about` custom page is listed in Studio, but the storefront preview returns HTTP 404 and Studio reports “No Weaverse content on this page.” No draft was changed. This change adds no route, live composition, Shopify query, alias, registry entry or preview preset.
