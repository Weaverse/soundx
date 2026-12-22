# SoundX Phase 1 release notes — draft

**Status:** Issue #8 Task 4 deployment and shopping-flow verification complete for the tested scope on Production. Final release acceptance is pending.

- **Storefront:** [sound-x.vercel.app](https://sound-x.vercel.app)
- **Deployment:** [Vercel Production · Current · Ready](https://vercel.com/the-weaverse-team/sound-x/DT9aqE2iXY8xvQGMxkQfW2kF39Xr), source `main`
- **Verified source:** [`fda06210c49f72146aad991ae21587e976834a11`](https://github.com/Weaverse/soundx/commit/fda06210c49f72146aad991ae21587e976834a11), merge of [PR #53](https://github.com/Weaverse/soundx/pull/53)
- **Studio:** the connected production canvas reported version marker `2026.12.21-2`; a separate published revision ID was not confirmed.

## What changed

- Shop by Brand now uses the images of Shopify resources linked from the Header menu. Header Blog opens News, and Footer Terms opens Terms of Service. Follow reads merchant-managed links and hides the row until there is a valid destination.
- Footer Legal and locale alignment was adjusted for desktop while keeping the tablet and mobile layouts. Internal navigation preserves the selected market and language.
- The [quick start](../README.md) and [handoff guide](handoff.md) document Shopify/Weaverse setup, settings, optional integrations and Preview/Production configuration.
- This build also includes the earlier Production readiness work from [PR #52](https://github.com/Weaverse/soundx/pull/52): market-aware cart and checkout eligibility, canonical and indexing controls, Resend-based Contact, Judge.me review support and performance improvements. Integration support in code does not mean the provider is configured on Production.

## Verified on Production

- Two anonymous Chromium sessions, desktop **1728 × 1000** and mobile **430 × 932**: Collection to Quietform PDP, Pearl/Onyx imagery and availability, matching purchased variant in cart, and Gift Card price/denomination updates. No order was placed.
- With a real cart, US → VN → US totals were **USD 299 → VND 2,663,373 → USD 100**. The Gift Card stayed at one unit; the unavailable Quietform quantity changed **1 → 0 → 0** and was not restored. The locale and selected options persisted. Rapid increases settled at three Gift Cards; the Drawer and `/cart` agreed, and removing the final item removed the active Checkout link from both.
- **Checkout and Order Summary passed on desktop and mobile (US).** The implementation owner's follow-up reached the Weaverse SoundX Shopify summary. One Quietform (Onyx / 6 months) showed USD 199.00 subtotal, free shipping, USD 17.67 estimated tax, and USD 216.67 total on desktop. The owner confirmed the same summary on mobile. The check stopped before placing an order.
- **Valid discount passed.** On desktop, Shopify showed one Arc One (Obsidian / 6 months) reduced from USD 159.00 to USD 135.15, a USD 23.85 saving (15%). Free shipping and USD 12.00 estimated tax brought the total to USD 147.15. The owner confirmed the USD 23.85 saving persisted from the mobile SoundX cart into Checkout.
- Header Blog and Footer Terms worked on both layouts with VN/EN. The sampled public routes returned HTTP 200, invalid route returned HTTP 404/noindex, and public canonicals used the Production domain without variant, market or sort query parameters. The sitemap contained **77 unique Production URLs**, with no Search, Cart or Account entries.
- The Production Studio Home canvas connected and Slideshow could be selected in Outline. Direct Design Mode responses had `private, no-store` and `noindex, nofollow`; the ordinary published PDP kept its canonical.

## Accepted limitations and open checks

| Item | Current state and release action |
| --- | --- |
| Newsletter | Deferred by [PR #52 review](https://github.com/Weaverse/soundx/pull/52#pullrequestreview-6430437320). Confirmed the unavailable notice and absence of signup controls in Home and Footer. |
| Follow and Accessibility links | Official social destinations and the approved Accessibility page are not in this release's menus. Do not use placeholders. [PR #53](https://github.com/Weaverse/soundx/pull/53) records the removal of the incorrect Accessibility link. |
| Customer Account | Production displays the unavailable state and login returns 404. The account environment group was not listed. Configure it and provide an approved test login, or explicitly accept deferring accounts. |
| Resend Contact | Published form is visible, but delivery configuration was not listed and the previously proposed sender DNS is not verified. An approved sending domain, inbox delivery test and Reply-To check remain open. |
| Judge.me | Production public reads returned 503 and the shopper section was hidden. Read token was not listed; live writes remain gated. Configure and recheck public reads, or explicitly defer them. |
| Studio and design | Read-only canvas and header checks are not complete Studio acceptance. Run the remaining hosted checklist cases and record [Design Review #9](https://github.com/Weaverse/soundx/issues/9) sign-off. |

PR #52 accepted carrying deployment, Checkout-summary and Resend verification forward for that merge; it did not mark those checks complete. See the [per-case production matrix and owners](../.weaverse/specs/2026-12-18--production-readiness-handoff/plan.md#issue-8--task-4-production-verification) for the evidence and next steps.
