# Main Blog

- Status — Implemented and verified locally; awaiting review
- Owner — SoundX storefront team
- Created — 2026-12-15
- Last Updated — 2026-12-15

## Original Prompt

[Issue #6 — Complete cart, customer account and content pages](https://github.com/Weaverse/SoundX/issues/6), task 3

> Implement the required Shopify content pages, blog/article templates, contact page and not-found experience. Keep Shopify content pages distinct from other page types.

## Approved scope

This change covers the blog listing at `/blogs/[blogHandle]`. The three supplied designs show an individual blog's feed. Article detail, an all-blogs directory, sitemap changes and the other issue tasks remain separate. Header and footer stay in the theme layout.

## Summary

The supplied live read identified a published `BLOG/news` page with a native `main` root and a `blogs` section. Main Blog keeps that exact type so the existing composition renders without a content migration. The shared schema allows one instance in the BLOG body. There is no alias, injected default section or fallback to the independently curated Home Articles carousel.

Shopify supplies titles, excerpts, publication dates, image records and destinations. The server computes reading time and passes only card data through the SDK. The merchant controls layout, headings, visibility, labels and metadata color. The feed follows publication order. The initial layout features up to four posts followed by six list cards, or six list cards when Featured is disabled.
