# Store policies

- Status: Verified on the local production build. Demo verification is pending.
- Owner: SoundX maintainers
- Created: 2026-12-08
- Last Updated: 2026-12-08

## Original Prompt

[SoundX issue #39](https://github.com/Weaverse/SoundX/issues/39) asks to publish terms of service, privacy, and refund policies in Shopify and serve all three URLs on the SoundX demo. Forward's Storefront API integration is the implementation reference.

## Summary

Shopify already exposes all three policy documents. SoundX loads and sanitizes their Shopify HTML on the server and serves them at `/policies/[handle]`. The sitemap uses the same loader to list published policy URLs.
