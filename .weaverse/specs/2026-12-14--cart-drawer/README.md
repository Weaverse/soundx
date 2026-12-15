# Cart Drawer

- Status: Drawer and Giftcard follow-up verified locally. Shopify rejected the
  invalid-code test; successful gift card application and removal were verified
  with a Storefront API fixture, not against a real card. Hosted checkout rates
  and discount combinations remain unverified.
  Editor feedback follow-up implemented, with browser verification pending.
- Owner: HoangHuy1305HP
- Created: 2026-12-14
- Last Updated: 2026-12-14

## Original Prompt

[Issue #6 — Complete cart, customer account and content pages](https://github.com/Weaverse/SoundX/issues/6)

> Complete the remaining storefront journeys using the established Next.js commerce foundation.
>
> 1. Implement the approved cart drawer/page, quantity updates, item removal, discount handling and Shopify checkout handoff. Verify repeated and rapid cart interactions.
> 2. Adapt the supported customer login, profile, orders and addresses flows to the theme design without weakening existing authentication or cache boundaries.
> 3. Implement the required Shopify content pages, blog/article templates, contact page and not-found experience. Keep Shopify content pages distinct from other page types.
> 4. Cover loading, empty, validation and failure states, including mobile and keyboard behavior.
> 5. Reuse existing capabilities where available, but bring their UI into the theme's visual system rather than leaving unrelated starter screens.
> 6. Share the affected routes and test evidence for technical and design review.

## Scope for this change

Implement the Cart Drawer on `feat/storefront-journeys` using the supplied Claude review. Preserve the existing full cart, Studio cart canvas, and Shopify checkout. Cart actions remain theme-owned. Browser and full repository checks are assigned to the orchestrator. Keep the changes in the worktree.

## Summary

One native cart dialog opens through the storefront header or Shopify Standard Actions. The drawer and server-seeded cart page share a Hydrogen provider, session and forms. The drawer includes order note and discount editors, reusable payment marks, and configurable USD free shipping progress. Shopify determines shipping, taxes and discount eligibility at checkout.

## Issue #6 follow-up

- Default the drawer's USD estimate to $200, matching the current Shopify Admin
  rule. Use Shopify's cart subtotal and preserve saved merchant overrides. Before
  publish, align the Studio threshold (currently $400 in draft and published)
  and Announcement Bar (currently advertises $49+) with the $200 Shopify rule.
  The theme does not read Admin shipping rules automatically.
- An outside press and release dismiss the active sheet first. A subsequent
  backdrop click dismisses the drawer. The active sheet's trigger regains focus.
- Add **Cart → Enable gift card**, off by default. The drawer supports
  applying gift cards. Both live cart surfaces show masked cards and support
  removing individual cards. Shopify provides the applied amount.
- Share Order Note's inline feedback across Note, Discount Code, and Giftcard.
  Confirmed Apply clears the submitted code and keeps the originating sheet
  open with its success message until dismissed. Preserve newer drafts and
  existing local validation messages.

[Issue #6](https://github.com/Weaverse/SoundX/issues/6)
