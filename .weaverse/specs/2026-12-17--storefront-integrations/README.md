# Storefront integrations

- Status — Judge.me rating and count verified on the local storefront with live store data. Resend Contact delivery verified locally. Newsletter signups deferred after PR review. Deployment verification pending.
- Owner — SoundX storefront team
- Created — 2026-12-17
- Last Updated — 2026-12-19

## Original Prompt

[Issue #7, Task 3](https://github.com/Weaverse/SoundX/issues/7)

> Implement only the third-party integrations agreed for this theme, with honest configured/unconfigured/failure states and server-only credentials.

The [implementation owner's proposal](https://github.com/Weaverse/soundx/issues/7#issuecomment-7765880848) covers Judge.me for published rating aggregates and Resend for Contact Us. Klaviyo is conditional on newsletter subscription being required for launch.

## Launch scope after PR review

[PR #52](https://github.com/Weaverse/soundx/pull/52#discussion_r4986048350) confirms Resend for Contact and defers Newsletter signups. The Home and footer Newsletter panels preserve merchant settings and display the unavailable message in place of the signup controls.

## Summary

Judge.me uses Shopify's standard rating and count metafields first. The existing server-side public badge lookup serves as the fallback where already wired. Products without an aggregate remain unrated on the storefront.

The Contact Us server action validates the shopper's input and calls Resend with a fixed sender and support inbox. The shopper's address is used as Reply-To. A successful response includes a message ID, and inbox delivery is confirmed separately.
