# Issue #5 Collection Showcase

- **Status** — Verified with Shopify, SDK fixtures, and Chromium. The implementation owner confirmed Studio editing and publication.
- **Owner** — SoundX maintainers
- **Created** — 2026-12-08
- **Last updated** — 2026-12-08

## Original Prompt

[SoundX Issue #5 — Implement the product detail page](https://github.com/Weaverse/SoundX/issues/5)

Implement the approved electronics and technology PDP with media gallery and zoom, product details, pricing, availability, variant selection and add-to-cart. Resolve the initial variant, synchronize its options with the URL, and handle unavailable combinations and sold-out products. Use Shopify resources or metafields for the approved specifications, information panels and recommendations where applicable. Expose the approved sections and controls in Studio, and verify responsive layouts, variants and the cart handoff. Comparison and other electronics-specific features require confirmed design scope. The main implementation is tracked in the [Main Product spec](../2026-12-04--main-product/README.md).

## Approved scope update

The Time limited sale Carousel becomes Collection Showcase, with its own Banner child and Add Section preset for PRODUCT body placement. Saved Product Slider sections retain their Pager or Carousel layout. New Product Slider instances use the Pager preset.

| Viewport | Frame | Banner | Reference banner size |
| --- | --- | --- | --- |
| Desktop | `1181:14751` | `1181:14770` | 363 × 365 px |
| Tablet | `1236:10828` | `1236:10837` | 547 × 365 px |
| Mobile | `1236:11577` | `1236:11586` | 382 × 289 px |

## Summary

The preset inserts a single editable Banner with an unset Collection picker. On a configured section, the loader supplies 16 initial cards. With Show badges enabled and a nonblank translation for Best Seller, tagged products appear first across the collection, preserving the collection’s Shopify order within each group. Otherwise the carousel uses Shopify order and omits badges. The dedicated endpoint appends at most 16 unique product GIDs per request. Products may include the current PDP product and out-of-stock items. Show badges defaults to on. Product counts, ratings, swatches, availability and prices use the existing shared card path.

Showcase follows the shared ProductCard image interaction. Hover or keyboard focus reveals a distinct catalog image; after a swatch selection the alternate comes from that variant's gallery. The saved Product Slider layouts retain their previous image behavior.

The default Banner uses the local `/sections/collection-showcase/banner-diamond.webp` art with a 45% Media overlay above it and HTML content above the overlay. Figma stores the diamond as a fill on each Banner Item, not a standalone layer. The lossless 1100 × 730 WebP renders the isolated fill from the native stop values and transform into one raster with no quadrant joins. Explicit numeric opacity takes priority, including zero. A custom image or solid color starts at zero when its overlay is unset. On theme defaults, the lowest measured contrast at 1728/834/430 px is 6.77/6.84/6.60:1 for the heading and 6.82/6.69/6.85:1 for the description.

## Manual Studio migration

1. Open the same PRODUCT template as the saved Carousel. Add **Collection Showcase** in the body.
2. Copy the Collection picker, Heading and heading level, View all label and URL, and any product card settings. Copy the Banner heading and level, description, image and alt text, background color, text color, overlay opacity, and CTA label and URL. Preserve intentional blanks and explicit zero. If the legacy Banner was deleted, remove the preset Banner. If it was hidden, hide the new Banner.
3. Preview and compare with the saved Carousel at desktop, tablet, and mobile widths. Check the collection order, CTA links, disabled states and pagination. Disable or remove the legacy section when ready.
