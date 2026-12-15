# Main Cart

- Status: Implemented and verified on localhost. Cart composition editing, Theme Settings, and both Cart preview modes were exercised in live Studio without publishing. Live coupon success and completion of Shopify Checkout remain unverified.
- Owner: @HoangHuy1305HP
- Created: 2026-12-10
- Last Updated: 2026-12-14

## Original Prompt

[SoundX Issue #6](https://github.com/Weaverse/SoundX/issues/6) asks to implement the approved cart drawer/page, quantity updates, item removal, discount handling and Shopify checkout handoff, and to verify repeated and rapid cart interactions.

## Approved scope

The original Main Cart handoff delivered one fixed, theme-owned Main Cart in the existing `/cart` route on `feat/storefront-journeys`. CartItems and OrderSummary sit in one Hydrogen CartProvider. Theme Settings control outer padding, empty cart content, discount entry, note entry, and payment marks.

The follow-up adds an editable `CUSTOM` composition below Main Cart. Collection Showcase is available in the Cart and Product body, with four, three, and two visible products at desktop, tablet, and mobile widths on Cart. Merchants choose which sections appear. A missing composition has an empty Studio canvas in design mode.

The subsequent Issue #6 preview follow-up uses the SDK design flag to expose two local controls on the fixed Main Cart. Empty cart shows the usual merchant-configured empty state and Continue Shopping action. Sample cart displays read-only item rows and totals through the same layout as the live cart. Studio starts with a populated real cart when available and otherwise starts with Sample cart. The choice lasts for the mounted React component.

Design evidence came from the approved Claude report at `/tmp/soundx-main-cart-review.L8vGGv/report.md` and the desktop, tablet, and mobile screenshots and XML at `/tmp/soundx-cart-figma.M2SCCb/`. The handoff's explicit decisions establish the layout and cart behavior.

| Viewport | Items | Summary |
| --- | --- | --- |
| Desktop | [1212:5535](https://www.figma.com/design/oJ1u6eu6ZPxP9FY3BFcipu?node-id=1212-5535) | [1212:6773](https://www.figma.com/design/oJ1u6eu6ZPxP9FY3BFcipu?node-id=1212-6773) |
| Tablet | [4034:59222](https://www.figma.com/design/oJ1u6eu6ZPxP9FY3BFcipu?node-id=4034-59222) | [4034:59239](https://www.figma.com/design/oJ1u6eu6ZPxP9FY3BFcipu?node-id=4034-59239) |
| Mobile | [1253:21256](https://www.figma.com/design/oJ1u6eu6ZPxP9FY3BFcipu?node-id=1253-21256) | [1253:21275](https://www.figma.com/design/oJ1u6eu6ZPxP9FY3BFcipu?node-id=1253-21275) |

## Cart Empty design update

The user approved updating the empty shopping cart block on `/cart` and
keeping the existing Weaverse composition below it. The approved frames are
[desktop (1728 px)](https://www.figma.com/design/oJ1u6eu6ZPxP9FY3BFcipu/Theme-Electronics---Tech?node-id=6356-18265&m=dev),
[tablet (834 px)](https://www.figma.com/design/oJ1u6eu6ZPxP9FY3BFcipu/Theme-Electronics---Tech?node-id=6356-19011&m=dev),
and [mobile (430 px)](https://www.figma.com/design/oJ1u6eu6ZPxP9FY3BFcipu/Theme-Electronics---Tech?node-id=6356-19675&m=dev).

The results block centers a 44 px title, a 14 px message, and the Start
Shopping action with 80 px vertical padding. The action uses the existing
merchant label and destination settings and falls back to `/collections`.
The Figma click interaction has an unset destination. The static frame spells
the action `Start Shoppping`, which is corrected to `Start Shopping`.

## Summary

The route loads the shopper's cart at request time. The cart panels share Hydrogen's native forms, cookie session, and mutation state. Line prices, discount allocations, and totals come from Shopify. During cost mutations and revalidation, the panels dim the last settled prices until the authoritative values arrive. The summary matches discount applications by code and retains applicability when allocation data is absent. Shipping and tax are calculated at checkout.

The delivery note editor keeps unsaved text local and displays the last settled note. Save, update, and clear use Hydrogen's note intent. The checkout link uses the existing HTTPS and credential validation. The five payment marks follow the artwork in the approved design. The Apple Pay mark comes from the [Simple Icons SVG](https://github.com/simple-icons/simple-icons/blob/develop/icons/applepay.svg), matching the icon named in the supplied Figma metadata.
