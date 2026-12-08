# Work log

## 2026-12-08

- Confirmed the demo returned `404` for both metadata endpoints before deployment. Reviewed the new routes against Forward's metadata approach.
- Reviewed the route code and documented the optional storefront origin in `.env.example`.
- Formatting, lint, TypeScript/GraphQL, all 233 tests, and the default Turbopack production build passed. A separate mocked Storefront probe covered two-page pagination, duplicate product handles, and cursor repetition.
- On the local production server, both endpoints returned `200` for `HEAD` and `GET`. Robots allowed `/` and `/products/` and pointed to the canonical sitemap. The XML listed 32 products, 14 collections, and three index pages. All 49 URLs returned `200` on the local production server. Recheck the public demo after release.
