# Work log

## 2026-12-07

- Read the three Figma sections. The mobile URL points to the full PDP, and its Collections layer is `1236:11560`. The section uses the existing Shopify catalog collection order and responsive navigation behavior.
- Added the heading and heading-level settings, the Weaverse PRODUCT registration, the gated PDP directory read, and section-scoped layout styles.
- Confirmed the local arrow artwork matches the Figma SVG. The Shopify directory supplies collection names and images at runtime.
- The SDK regression covers edited and blank headings, internal links, and gated directory reads for authored visibility. Formatting, lint, TypeScript and GraphQL validation, all 227 tests, and `git diff --check` passed. The production build passed in an isolated copy without local credentials.
- Chromium verified the production SDK fixture at 1728, 834, and 430 px. The rail showed 6/4/2 cards with 160 px thumbnails, reached both ends through Next and Previous, and had no horizontal page overflow. Screenshots use representative collection data. The saved template placement and live Studio editing remain unverified.
