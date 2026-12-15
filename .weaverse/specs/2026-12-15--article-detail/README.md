# Article Detail

- Status — Implemented and verified locally; awaiting review. Studio visibility change blocked.
- Owner — SoundX storefront team
- Created — 2026-12-15
- Last Updated — 2026-12-15

## Original Prompt

[Issue #6 — Complete cart, customer account and content pages](https://github.com/Weaverse/SoundX/issues/6), task 3

> Implement the required Shopify content pages, blog/article templates, contact page and not-found experience. Keep Shopify content pages distinct from other page types.

## Approved scope

Implement Article Detail at `/blogs/[blogHandle]/[articleHandle]` and link Main Blog cards to it, including Load More. Keep Home Articles destinations unchanged. The approved decision supersedes the review's two-section proposal and the earlier Main Blog external destination contract.

## Summary

Shopify owns article content and the H1. The route reads and sanitizes the article, then passes it to one Main Article section through the ARTICLE data context. The shared default template contains `main`, `blog-post` and `related-articles`. Only `blog-post` is implemented here. Studio does not list the legacy related node in the Outline, so its visibility could not be set. Its ID, settings and authored position were not changed. No public composition is synthesized.
