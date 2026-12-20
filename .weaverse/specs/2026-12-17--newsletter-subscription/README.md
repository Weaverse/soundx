# Newsletter subscription

- Status — Deferred for launch after PR #52 review. Home and footer retain their authored content and show the unavailable state.
- Owner — SoundX storefront team
- Created — 2026-12-17
- Last Updated — 2026-12-19

## Original Prompt

[Issue #7, Task 3](https://github.com/Weaverse/SoundX/issues/7)

> Implement only the third-party integrations agreed for this theme, with honest configured/unconfigured/failure states and server-only credentials.

## Approved scope

> ok, vậy triển khai Newsletter trước, bạn hãy triển khai đi

## Summary

The homepage Newsletter section and the footer submit explicit email marketing signups through a shared Next.js Server Action. The server checks input and submits a list-specific Klaviyo subscription job. Studio and section previews simulate the submission. The storefront reports receipt of the request and lets the Klaviyo list control whether email confirmation is required.
