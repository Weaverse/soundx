# Sitemap and robots

- Status: Verified on the local production build. Demo verification is pending.
- Owner: SoundX maintainers
- Created: 2026-12-08
- Last Updated: 2026-12-09

## Original Prompt

[SoundX issue #38](https://github.com/Weaverse/SoundX/issues/38) requests a valid `/sitemap.xml` with reachable product URLs and a `/robots.txt` that allows the home and product paths and links to the sitemap. The issue asks to follow Forward's Next.js metadata routes and add content and policy URLs as their routes land.

## Summary

Next.js serves both metadata routes. The sitemap uses the published Shopify catalog and includes home, product, and collection URLs. Both routes use the configured storefront origin, Vercel's production domain, or the local default.

## Review follow-up

Resolve the robots sitemap origin at request time so a production artifact can run with a different public origin from its build environment.
