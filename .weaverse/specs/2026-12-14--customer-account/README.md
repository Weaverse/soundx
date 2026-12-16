# Customer Account

- Status: Task 2 is implemented and verified with production Chromium,
  a Customer Account API fixture, and a read-only live Studio preview.
  Real Shopify customer sign-in and writes are not yet verified.
- Owner: HoangHuy1305HP
- Created: 2026-12-14
- Last Updated: 2026-12-14

## Original Prompt

[Issue #6, task 2](https://github.com/Weaverse/SoundX/issues/6) asks SoundX to
adapt the supported customer login, profile, orders, and addresses flows while
preserving authentication and cache boundaries. The user authorized the
configuration, cookie storage, and route wiring after registering the local
Shopify callback and origin. The user requested a minimal account screen for
testing before implementing the approved design.

## Follow-up scope

Implement the approved My Account dashboard on `feat/storefront-journeys`
after the Claude design review. Keep the account theme-owned and reuse
existing Theme Settings. Use Shopify-hosted order details and support
name and address updates through the Customer Account API.

## Summary

Read the Customer Account settings in SoundX's server-only Shopify environment
module. Document the variable names and keep local credentials in `.env.local`.
Create the Hydrogen session on the first call and reuse it for the lifetime of
the server module.
Use a separate manager per request. The manager uses authenticated encryption
from Forward to store private session data in an HTTPS-only cookie.
The proxy handles Shopify's four authentication endpoints and the account page
reads the session through a read-only manager.

The dashboard reads recent orders, profile and formatted addresses from the
token-scoped Customer Account API. Native sign-in and sign-out are preserved.
Profile editing is limited to first and last name. A native dialog and address
drawer support account updates, including setting a default address. Studio
account URLs load existing global settings and display a read-only account
message before any customer session read.
