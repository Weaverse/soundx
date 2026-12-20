# Work log

## 2026-12-16

Preserved the Collection loader example and applied its market resolution pattern to the remaining product-bearing Weaverse sections. Updated the Showcase SDK fixture to verify VN pricing on the initial and subsequent pages and to reject a cursor issued for another market.

- Node 24.14.1 and Bun 1.3.14. All 237 repository tests passed, plus typecheck, GraphQL checks, lint, production build, and diff whitespace checks. Biome check passed for the touched source and test files. Repository-wide format check still reports prior whitespace in src/app/page.tsx, src/app/products/page.tsx, and src/lib/storefront/locale-href.ts.
- Read real US/USD and VN/VND storefront HTML from the Issue #7 dev server. Verified prices and links in the Home Collection, Comparison, and Product Slider sections, and the PDP Similar Products and Collection Showcase sections. Product Slider showed Sonic Pulse Mini at USD 67.00 and VND 1,782,000.
- Standalone loader fixture confirmed VND and market-preserving product links in Image Hotspot, Comparison, Featured Product purchase and specifications layouts, and Product Slider. Showcase pagination and cross-market cursor rejection passed in the repository fixture. Live Studio editing and a real Showcase pagination boundary remain unverified.
