# SoundX Order Detail

- Status — In review
- Owner — SoundX storefront team
- Created — 2026-12-15
- Last Updated — 2026-12-15

## Original Prompt

[Issue #6 — Complete cart, customer account and content pages](https://github.com/Weaverse/SoundX/issues/6), Task 2 follow-up:

> Open order details from My Account at `/account/orders/[orderId]`. Use the supplied desktop, tablet and mobile Figma frames and a request-time, no-store Shopify Customer Account API read. Retain the selected history page when returning. Invalid or foreign orders must return 404 without disclosing data. Review the result without committing or pushing.

This follow-up replaces the hosted order-status link used by the original My Account dashboard. It does not change the account editor, OAuth protocol handlers, or merchant Theme Settings.

## Summary

Order Detail is a fixed theme-owned Account view with shared chrome, typography, color tokens, and localized account labels. Shopify is the source for historical items, amounts, discounts, delivery address, and order status. It does not reconstruct orders with current catalog or Storefront Cart data. No Weaverse sections or Shopify records are created.
