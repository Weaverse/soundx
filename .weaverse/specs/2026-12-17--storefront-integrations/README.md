# Storefront integrations

- Status — Judge.me rating and count verified on the local storefront with live store data. Resend adapter implemented. Local inbox receipt verified by the implementation owner. Deployment verification pending.
- Owner — SoundX storefront team
- Created — 2026-12-17
- Last Updated — 2026-12-17

## Original Prompt

[Issue #7, Task 3](https://github.com/Weaverse/SoundX/issues/7)

> Implement only the third-party integrations agreed for this theme, with honest configured/unconfigured/failure states and server-only credentials.

The [implementation owner's proposal](https://github.com/Weaverse/soundx/issues/7#issuecomment-7765880848) covers Judge.me for published rating aggregates and Resend for Contact Us. Klaviyo is conditional on newsletter subscription being required for launch.

## Summary

Judge.me uses Shopify's standard rating and count metafields first. The existing server-side public badge lookup serves as the fallback where already wired. Products without an aggregate remain unrated on the storefront.

The Contact Us server action validates the shopper's input and calls Resend with a fixed sender and support inbox. The shopper's address is used as Reply-To. A successful response includes a message ID, and inbox delivery is confirmed separately.
