# Plan

1. Build the default SoundX product path from the canonical Shopify handle returned by a successful product read.
2. Use it in Collection, Product Slider, Image Hotspot, Comparison, and both Featured Product layouts. Keep swatches, gallery controls, quick view, and configured collection links independent.
3. Verify rendered link destinations, missing-product behavior, and the local Next route. Run the repository checks.

## Deferred

The product detail content, variant URL selection, and cart behavior are covered by the later Issue #5 implementation steps.

## Files touched

- `src/lib/storefront/shopify/product-card.ts`
- Product renderers and loaders in `src/sections/collection`, `src/sections/featured-product`, `src/sections/comparison`, `src/sections/image-hotspot`, and `src/sections/product-slider`
- Existing tests and fixtures for the affected product cards and links
