# Customer Reviews

- Status: Implemented for review; live submission disabled pending verification.
- Owner: SoundX storefront maintainers
- Created: 2026-12-17
- Last updated: 2026-12-17

## Original Prompt

[Issue #7](https://github.com/Weaverse/soundx/issues/7), Customer Reviews: add one PRODUCT body section with four merchant controls, responsive summary and a paginated storefront list, and a keyboard-accessible inline write form. Use the public Judge.me widget on the server and use a gated Server Action for write requests. Verify the nine Figma frames, use real data for Arc One and Pulse Mini, and use fixtures for submission. Stop at a checked diff; do not commit, deploy, or change store configuration.

## Summary

The PDP loads reviews only when the authored composition needs them or during a Studio preview. Client data is restricted to the display fields for published reviews. Studio uses synthetic product reviews and never forwards a submission. The storefront does not enable actual writes by default and never treats an empty HTTP 200 as proof that Judge.me accepted a review.
