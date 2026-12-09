# Work log

## 2026-12-08

- Compared Forward's shared handler with the installed `@weaverse/hydrogen` 6.8.0 contract. A trial against Shopify showed that the SDK lists the published Shipping Policy. Added it to the policy loader's result so the route and sitemap both serve it.
- Formatting, lint, TypeScript/GraphQL, all 233 tests, and the default Turbopack production build passed.
- Both manifest endpoints returned `200` for `GET` and `HEAD` in development and on a local production build. The production build used `sound-x.vercel.app` for all six required links. The local UCP endpoint, sitemap, and four policy pages returned `200`. The sitemap listed 53 URLs, including Shipping Policy.
- Re-ran all checks before committing. With the local origin configured as `http://localhost:3001`, both manifests used that origin for all six links. Rebuilt with the demo origin and confirmed the production links and their destinations again.
- Reproduced the CI prerender failure in a clean checkout without Shopify environment variables. Both manifest routes now defer the shared Shopify client creation until request time. The same build passed without Shopify configuration. After supplying that configuration only at runtime, both routes returned `200` for `GET` and `HEAD` with all six expected links. Formatting, lint, TypeScript/GraphQL, and all 233 tests also passed.
