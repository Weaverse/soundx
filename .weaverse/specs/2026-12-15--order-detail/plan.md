# Order Detail implementation plan

## Design and interaction

Claude reviewed the supplied Figma nodes in plan mode. The Order frames use the same layers and sample content: desktop `1380:13915` (1728 × 1751), tablet `1380:14065` (834 × 2325), and mobile `1380:14215` (430 × 2489). The tablet mock clips a desktop header instance; render the existing SoundX header and footer instead of reproducing the clipping.

| Part | Desktop / tablet | Mobile | Figma child nodes |
| --- | --- | --- | --- |
| Content and sides | Cap at 910 px; 24 px gutters on tablet (786 px content) | 20 px gutters (390 px content) | `1380:13919`, `1380:14069`, `1380:14219` |
| Detail grid | 500 px items, 56 px gap, 354 / 230 px address and status | One column; items, totals, address, status; 40 px before address | `1380:13928`, `1380:14078`, `1380:14228` |
| Heading and overview | Inter 44/55 H1; 4 px to return link; 24 px to two 14/21 metadata lines and 24 px to the grid | Same | `1380:13920`, `1380:13925`, `1380:14220` |
| Line item | 120 × 120 px thumbnail, radius 4 px, 16 px between image and copy; 24 px between lines | Thumbnail about 120 × 127 px in sample; names and chips can wrap | `1380:13933`, `1380:14083`, `1380:14233`, `1380:14246` |
| Totals | 320 px wide, aligned right; 1 px rules; 14 px labels and 20/30 total | Full content width | `1380:14014`, `1380:14164`, `1380:14314` |
| Shipping and status | 20/30 headings, 12 px inside groups, 24 px between groups; existing outlined badge | Same, content-dependent heights | `1380:14051`, `1380:14201`, `1380:14351`, `1380:14062` |

The dashboard prototype links `1380:13603` and `1380:13618` to the Order frame. Return to My Account navigates without animation. Preserve both order and address paging cursors when used; anchor the return at the order history. Use the shared theme tokens, including the date formatter and link states. Figma sample amounts are inconsistent; compare typography and placement, not sample arithmetic.

## Data and HTTP

- Reference: Forward `65900ed310642634d5d66359783f703ba6b31dfd`, `src/app/[locale]/account/orders/[orderId]/page.tsx` and `src/lib/account/{account-view,queries}.ts`, for its signed-in route, one-shot refresh and exact customer ownership check.
- Reference: Pilot `21e920c0c2ce87c516a089f2aad0d543a02f8066`, `app/routes/account/orders/{order,order-query,order-line-item,order-summary}.tsx`, for Customer Account API selections and the separation of line items and totals. Do not copy Pilot’s route token or its partial savings calculation.
- Keep the Shopify order identity in the dashboard and accept a canonical numeric GID suffix internally. Verify ownership before response streaming so both missing and foreign order URLs have the same HTTP 404. The page verifies ownership again when loading private data; no cross-request order caching or private headers between Proxy and page. Handle API failure separately.
- Read order line and shipping discounts as allocations, not face values. Show Total savings only when supported by complete order data; show Shopify’s total unchanged. Do not guess a shipping address or track delivery from a payment status.

## Verification

- Production Chromium at 1728, 834 and 430 px; measure gutters, columns, thumbnails, summary, tab focus, and wrapping with a long title, multiple badges, and a multiline address.
- Verify real HTTP status, robots and cache headers, login and one-shot refresh, distinct synthetic customers, pagination and return, loading and non-disclosing errors. Distinguish real Shopify access from fixtures.
- Run `format:check`, `lint`, `typecheck` (which includes GraphQL), `test`, `build`, and `git diff --check`.

## Deferred work

No tracking links, storefront checkout changes, or Studio settings. Live owner/foreign verification requires an authenticated test customer with orders and a separate second customer.

## Files touched

- `src/app/account/` order history, access/navigation, and the `orders/[orderId]` route
- `src/lib/storefront/shopify/` dashboard identity and order reads, `src/proxy.ts`, and the existing Account translations
- Order-focused regressions and this spec folder
