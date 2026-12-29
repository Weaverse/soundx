# SoundX — Phase 1 release draft

- **Theme name:** SoundX — proposed, pending approval. [Issue #8](https://github.com/Weaverse/soundx/issues/8) lists Tech as a temporary name.
- **Proposed version/tag:** `0.1.0` / `v0.1.0` — pending approval. [`package.json`](../package.json) declares `0.1.0`; no local or remote tags or GitHub releases were found for SoundX. The `v` prefix is proposed for the first tag, not an established repo convention.
- **Approval:** [@hta218 approved PR #53 for merge as the Phase 1 technical handoff](https://github.com/Weaverse/soundx/pull/53#pullrequestreview-6452745106). Task 4 verified the deployed build and the shopping flows below. Final release approval is pending: [Design Review #9](https://github.com/Weaverse/soundx/issues/9) is open, and hosted Studio checks and integration launch decisions remain outstanding.

- **Storefront:** [sound-x.vercel.app](https://sound-x.vercel.app)
- **Task 4 deployment:** [Vercel Production deployment](https://vercel.com/the-weaverse-team/sound-x/DT9aqE2iXY8xvQGMxkQfW2kF39Xr), source `main`
- **Task 4 QA source:** [`fda06210c49f72146aad991ae21587e976834a11`](https://github.com/Weaverse/soundx/commit/fda06210c49f72146aad991ae21587e976834a11), merge of [PR #53](https://github.com/Weaverse/soundx/pull/53)
- **Customer Account QA source:** [`7499bea`](https://github.com/Weaverse/soundx/commit/7499beac2e0d7d52fea1f67aa990b71287497ab5), merge of [PR #61](https://github.com/Weaverse/soundx/pull/61). [Production deployment confirmation](https://github.com/Weaverse/soundx/issues/8#issuecomment-8029433316)
- **QA record:** `bc8839c` records the [Task 4 report](../.weaverse/specs/2026-12-18--production-readiness-handoff/plan.md#issue-8--task-4-production-verification) and notes; it is not the deployed SHA or the proposed tag target.
- **Studio:** the connected production canvas reported version marker `2026.12.21-2`; a separate published revision ID was not confirmed.

## What changed

- Shop by Brand now uses the images of Shopify resources linked from the Header menu. Header Blog opens News, and Footer Terms opens Terms of Service. Follow reads merchant-managed links and hides the row until there is a valid destination.
- Footer Legal and locale alignment was adjusted for desktop while keeping the tablet and mobile layouts. Internal navigation preserves the selected market and language.
- The [quick start](../README.md) and [handoff guide](handoff.md) document Shopify/Weaverse setup, settings, optional integrations and Preview/Production configuration.
- This build also includes the earlier Production readiness work from [PR #52](https://github.com/Weaverse/soundx/pull/52): market-aware cart and checkout eligibility, canonical and indexing controls, Resend-based Contact, Judge.me review support and performance improvements. Integration support in code does not mean the provider is configured on Production.

## Verified on Production

### Task 4 storefront QA on `fda0621`

- Two anonymous Chromium sessions, desktop **1728 × 1000** and mobile **430 × 932**: Collection to Quietform PDP, Pearl/Onyx imagery and availability, matching selected variant in cart, and Gift Card price/denomination updates.
- With a real cart, US → VN → US totals were **USD 299 → VND 2,663,373 → USD 100**. The Gift Card stayed at one unit; the unavailable Quietform quantity changed **1 → 0 → 0** and was not restored. The locale and selected options persisted. Rapid increases settled at three Gift Cards; the Drawer and `/cart` agreed, and removing the final item removed the active Checkout link from both.
- **Shopify Order Summary passed on desktop and mobile (US).** The desktop capture showed one Quietform (Onyx / 6 months), USD 199.00 subtotal, free shipping, USD 17.67 estimated tax, and USD 216.67 total. The implementation owner confirmed the same summary on mobile. The follow-up supersedes the initial checkout handoff checkpoint.
- **Valid discount passed.** The desktop Shopify summary showed one Arc One (Obsidian / 6 months) reduced from USD 159.00 to USD 135.15, a **USD 23.85 saving (15%)**. Free shipping and USD 12.00 estimated tax brought the total to USD 147.15. The implementation owner applied the code in the mobile SoundX cart and confirmed it carried into Shopify Checkout with the same USD 23.85 saving. The desktop capture verifies the discount in the hosted summary, not where the code was entered. QA stopped at Order Summary; no order was placed or payment made.
- Header Blog and Footer Terms worked on both layouts with VN/EN. The sampled public routes returned HTTP 200, invalid route returned HTTP 404/noindex, and public canonicals used the Production domain without variant, market or sort query parameters. The sitemap contained **77 unique Production URLs**, with no Search, Cart or Account entries.
- The Production Studio Home canvas connected and Slideshow could be selected in Outline. Direct Design Mode responses had `private, no-store` and `noindex, nofollow`; the ordinary published PDP kept its canonical.

### Customer Account QA on `7499bea`

- A test customer completed Shopify sign-in and returned to My Account on `sound-x.vercel.app`. The profile, saved address, order history, and an order detail loaded successfully.
- Sign-out returned to the storefront home page. Browser Back and reload on `/account` both showed the sign-in panel and kept profile, address, and order data hidden.

## Release decisions still open

Final design sign-off and the remaining hosted Studio checks are pending. Judge.me public reads returned HTTP 503 in Task 4, and live review submissions remain gated. See the [release handoff](handoff.md#phase-1-release-handoff) for owners and closure criteria.

## Accepted limitations

- @hta218 approved shipping the SoundX demo with live Contact email delivery deferred. The [Resend setup guide](handoff.md#resend-contact-delivery) covers enabling live delivery on a merchant storefront. [Phase 1 Resend decision](https://github.com/Weaverse/soundx/issues/7#issuecomment-8029434286)
- Newsletter signup was [approved for deferral in PR #52](https://github.com/Weaverse/soundx/pull/52#pullrequestreview-6430437320). On Production, Home and Footer show the unavailable notice without signup controls.
- Follow stays hidden until the merchant supplies official social URLs. [PR #53](https://github.com/Weaverse/soundx/pull/53) recorded omitting Accessibility until the approved page is available. Neither uses placeholder links.
