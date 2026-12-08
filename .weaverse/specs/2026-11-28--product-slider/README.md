# Product Slider

- Status: Implemented; not published
- Owner: SoundX maintainers
- Created: 2026-11-28
- Last Updated: 2026-12-07

## Original prompt

Within [Issue #3: Implement the homepage and editorial sections](https://github.com/Weaverse/SoundX/issues/3), add a standalone Product Slider: an editable nested Banner beside an ordered, manually picked list of Shopify products. Leave Featured Product, Collection, and Image Hotspot layouts unchanged.

## Summary

Figma frames: [desktop](https://www.figma.com/design/oJ1u6eu6ZPxP9FY3BFcipu/Theme-Electronics---Tech?node-id=1542-15973&m=dev), [tablet](https://www.figma.com/design/oJ1u6eu6ZPxP9FY3BFcipu/Theme-Electronics---Tech?node-id=1569-16325&m=dev), and [mobile](https://www.figma.com/design/oJ1u6eu6ZPxP9FY3BFcipu/Theme-Electronics---Tech?node-id=1582-17290&m=dev). All three use the square art already stored as `public/sections/image-with-text/terrace-speaker.png`.

The common preset creates Banner (Eyebrow → Heading), then one blank Product. There are no authored or hardcoded product details on the storefront. A slider without loaded products shows the Banner without a slider panel.

## Issue #5 scope update

[Issue #5: Product detail page](https://github.com/Weaverse/SoundX/issues/5) adds the approved Time limited sale design as the Carousel layout of Product Slider. The existing preset opens in Pager. In a PDP draft, add Product Slider, choose Carousel, edit the section header and Banner content, and add Product blocks in campaign order. The shared Banner image, text color, and overlay controls use design defaults based on the layout. An explicit cleared image removes the artwork.

Carousel uses tablet option A. The banner sits beside one whole product card on tablet and four on desktop. Mobile stacks the banner above two whole cards. Only the product track scrolls. Catalog prices and availability come from the existing Product loader. The default watch art appears on tablet and mobile. Both CTA URLs start blank.

Implementation is in the local worktree. Repository checks and browser and Studio verification are pending.

## December 8 Carousel follow-up

Carousel now takes one Shopify Collection selected on the shared PRODUCT template. Its first 16 products use Shopify's default collection order. Later pages append through the existing Main Collection API. The saved Product blocks continue to drive Pager. An unset, empty, or unavailable collection keeps the Carousel header and authored Banner visible, with a scoped hint in Studio.

The default Carousel Banner references the original Figma diamond SVG on white. A saved color supplies the solid background when the image is cleared. A selected image covers the Banner beneath the overlay and copy. OMP supplies the SVG and owns the integration checks.

## Collection Showcase split

The [Issue #5 Collection Showcase spec](../2026-12-08--collection-showcase/README.md) supersedes the Carousel insertion instructions and Banner artwork above. New Product Slider sections use the Pager preset. Saved Carousels remain editable with their original section and child types. The new spec contains the manual Studio migration.
