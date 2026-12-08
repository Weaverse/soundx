# Issue #5 Main Product

- **Status** — Verified with live Shopify, and the implementation owner confirmed Studio edits and publication on the PRODUCT template
- **Owner** — @HoangHuy1305HP
- **Created** — 2026-12-04
- **Last updated** — 2026-12-08

## Original Prompt

[SoundX Issue #5 — Implement the product detail page](https://github.com/Weaverse/SoundX/issues/5)

The issue requests the approved electronics and technology PDP with media gallery and zoom, product information, prices, availability, variant selection, and add-to-cart. It calls for a valid initial variant and URL synchronization, with explicit handling of unavailable combinations and sold-out products. It also requests approved specifications, information panels, and recommendations backed by Shopify resources or metafields where appropriate, and limits comparison and other electronics-specific work to confirmed design scope. Expose applicable sections and settings in Studio and verify desktop, mobile, variants, and the cart handoff. Technical reviewer @hta218, visual reviewer @imsinhp, dependency #2, design review #9.

## Approved milestone

Implement Main Product using the approved Claude handoff and user follow-up. Desktop nodes are `1634:17912` and `3964:25067`, tablet nodes `3973:25308` and `3973:25323`, mobile nodes `3973:25590` and `3973:25605`. The shipping note is merchant-authored and starts blank. The description uses Shopify plain text rendered by React in a native closed disclosure. The user requested local review at the diff.

## Summary

The product route resolves catalog data and the PRODUCT composition in parallel. Shopify's default variant initializes selection. Known option values from the URL resolve against paged product variants, and the resulting variant supplies price, availability, and the cart merchandise ID. Variant links carry the complete selection and retain unrelated query parameters. The Shopify media track uses the chosen variant's assigned image as its lead and retains the remaining media order. A distinct image assigned to the same Finish supplies Quietform Pearl's lead when its selected variant reports the shared Onyx image.

Studio can insert one Main Product in the PRODUCT body. Its preset provides fixed Breadcrumb, Gallery, and Product Details slots, with fixed Info and Purchase groups and reorderable or removable leaf blocks. Hydrogen owns GET and POST at `/api/cart`. The form uses the SDK binding and reports success after the cart confirms the quantity.


## December 8 Similar Products follow-up

Align product-card rows across the PDP rail and apply badge-first order within eligible matching-tag recommendations before the merchant limit. The first render and Studio edits use the same Show badges and translated label gate. Chromium and SDK fixture coverage is recorded in the work log.
