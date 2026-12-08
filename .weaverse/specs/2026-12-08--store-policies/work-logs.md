# Work log

## 2026-12-08

- Confirmed Shopify Storefront API returns a nonempty Terms of Service, Privacy Policy, and Refund Policy. The three demo URLs returned `404` before the theme routes were deployed.
- Added the policy loader and route. Deferred metadata's Shopify call until request time to resolve the development prerender error. Verified all three pages return `200` with their Shopify titles and content on the local development server.
- Added policy URLs to the sitemap using the shared loader. The catalog sitemap still renders if the policy query fails.
- A mocked Storefront API probe verified that empty and missing policies are omitted and catalog URLs survive a policy query error. Formatting, lint, TypeScript/GraphQL, all 233 tests, and the default Turbopack production build passed.
- Validated the production-local sitemap XML and its three canonical policy URLs. All 52 listed URLs returned `200`. Each policy rendered its Shopify title and body, and the existing UCP route returned version `2026-08-25`.
