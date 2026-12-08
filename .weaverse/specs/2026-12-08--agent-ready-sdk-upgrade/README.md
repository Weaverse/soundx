# Agent Ready SDK upgrade

- Status: Verified locally with the default production build. Deployed demo verification is pending.
- Owner: SoundX maintainers
- Created: 2026-12-08
- Last Updated: 2026-12-08

## Original Prompt

[SoundX issue #37](https://github.com/Weaverse/soundx/issues/37) requests upgrading Shopify Hydrogen and `@weaverse/hydrogen`, retesting existing features, and confirming that the demo still serves its UCP profile. The dependency upgrade is the first change in the combined Agent Ready release under issue #36.

## Summary

Pin Hydrogen to `2026.10.4` and `@weaverse/hydrogen` to `6.8.0`. Hydrogen now reads Shopify taxonomy category filters from URLs. Apply SoundX's existing filter scope when rendering Shopify facets and parsing incoming filter URLs.
