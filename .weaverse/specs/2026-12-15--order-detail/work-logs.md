# Work log

## 2026-12-15 — Design and data review

- Claude used `/soundx-figma-review` in plan mode. All three exact frames matched the same Order design. The review read the child dimensions, full tablet screenshot, desktop/mobile content renders, and prototype navigation. No design, store or Studio content was changed.
- Adapted the authenticated route and session pattern from Forward and the order selections and UI decomposition from Pilot. Checked the installed Next streaming guide: a request-time `notFound()` after the Cache Components shell streams can still return HTTP 200; an ownership check in Proxy is required to guarantee HTTP 404.
- The existing HTTPS QA browser had no signed-in customer. The configured real Shopify login entry returned HTTP 303 to the authorization endpoint for Shop ID 94093181222 with `private, no-store`. No OTP, order data or real customer token was collected.

## Production acceptance

- Route `/account/orders/[orderId]` links from My Account using the Shopify order ID. Return restored both paging cursors and `#orders` after keyboard activation. A touch tap on the mobile viewport also landed at the orders heading, 0.39 px from the top of the viewport.
- Production Chromium at 1728 / 834 / 430 px measured outer content widths 910 / 786 / 390 px and summary widths 320 / 320 / 390 px. Wide columns measured 500 + 56 + 354 px and 500 + 56 + 230 px. Thumbnails measured 120 × 120 px on desktop/tablet, and 120 × 126.6 px on mobile. The H1 was 44/55 px in all three. The synthetic long title, multiple badges, and seven-line shipping address did not overflow. Missing address, image and discounts showed a text fallback, a thumbnail placeholder and no savings respectively.
- Visual differences: shared theme chrome and background, the existing discount-ticket icon, locale-formatted dates and amounts, and no repeated discount code rows in the summary. The separate line-level discounts and a verified aggregate savings are displayed; the amounts in the design are not treated as real order totals.
- The production fixture returned HTTP 404 with equal bodies, `private, no-store` and `noindex` for malformed, missing and foreign orders. The owner received HTTP 200, a loading state before data, and paginated line items. Studio did not query the order. Verified signed-out navigation, one successful session refresh, the loop guard, sanitized HTTP 502 on provider failure, and exact decimal savings including shipping allocations.
- The live store accepted the signed-out path: Order Detail returned HTTP 307 to the existing login route, preserving the order and requested history cursor; the login route returned HTTP 303 to Shopify. Owner, foreign-order, expiry and order rendering checks used synthetic Shopify responses. Real authenticated orders and the exact live order payload remain unverified.
- `bun run format:check`, `bun run lint`, `bun run typecheck` (including GraphQL), `bun run test` (258 passed), `bun run build` and `git diff --check` passed. No commit, push, or external write.
