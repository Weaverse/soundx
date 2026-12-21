# Work log

## 2026-12-16

- Implemented the responsive Footer and mounted the shared market picker in the existing Header slot. Preserved unrelated worktree changes.
- Chromium on a production build with real Shopify navigation and localization: tablet bottom bar 834 × 113 px; trigger at x260.9/y32, copyright y66, first payment at x506/y44.5. Mobile bar 430 × 204 px; four groups at y32/67/113/148, left inset 40 px. Trigger was about 191 × 26 px vs. the Figma 192 × 26 px. Differences: intentional higher-contrast text and storefront copyright/theme copy. At 1728 px the Footer stays in its existing arrangement and only the Header trigger is visible.
- Tablet keyboard: Enter opened and focused Search, Tab reached the filtered country radio, and Escape returned focus to the trigger. Panel measured 360 px wide, 256 px country list, and 8 px above the trigger; transition 220 ms. At 320 px a long Shopify country name truncated without hiding its currency or chevron. Apply stayed within the viewport; reduced motion reported 0 s.
- Real Storefront API: mobile touch switched the PDP from US/USD to VN/VND; the POST returned 200 and both placements read Vietnam/VND/English. Direct `VN + VI` locale lookup returned `VN/EN/VND` (200); applying that unsupported pair returned 422. No cart or checkout mutation was made.
- Real Weaverse Studio: using the existing localhost project, mobile preview at 416 px showed the panel trigger. Disabling the Footer setting removed the row and left 20 px between Legal and Copyright (bar height 204 → 158 px). Re-enabling restored it. Original switch value restored; did not save a draft or publish.
- `bun run lint`, `bun run typecheck` (including GraphQL), `bun run test` (237 passed), `bun run build` and `git diff --check` passed. Changed source files passed scoped Biome formatting. Repo-wide `bun run format:check` reported pre-existing formatting differences in `src/app/page.tsx`, `src/app/products/page.tsx`, and `src/lib/storefront/locale-href.ts`; left untouched.

## Issue #8 · Phase 1 Footer

- Aligned the desktop container and navigation rows to Figma `1236:12412`, `1236:12685`, and `1236:13197`. Kept the existing mobile disclosure, newsletter, legal links, and tablet/mobile locale picker.
- Updated Shopify `footer-navigation` only. New arrivals uses the catalog's newest sort until there is a matching collection. Field notes uses the published News blog until a dedicated blog exists. Delivery and Returns use the Shopify Shipping and Refund policies.
- Follow is a heading until the merchant supplies official Instagram, YouTube, and Pinterest URLs. The navigation reader preserves Shopify's heading-only `#` rather than turning it into a Home link.

### Follow-up: social links and desktop locale

- Reread Shopify Admin and Storefront API: the menu order and internal destinations still match the release mapping. Follow has no children. No further Admin changes were needed; official social URLs are pending from the merchant.
- Footer now omits missing or placeholder social links and drops the entire Follow row when none remain. Valid links retain merchant labels, order, queries, and fragments. The desktop Footer picker sits beside the legal links, using the same settings and interaction.
- Local production Chromium at 1728, 834, and 430 px: verified the real empty group and isolated fixtures containing three valid links, one placeholder plus two valid links, and all invalid links. Mobile expanded Follow and navigated to each exact fixture URL without publishing them. Checked ten real internal destinations and the VN/EN newest-sort link.
- Node 24.14.1 and Bun 1.3.14: format, lint, typecheck, test (270 passed), build, and `git diff --check` passed.

### Follow-up: desktop Legal and locale alignment

- Measured Figma desktop bottom bar `3923:13241`: 40 px side gutters, 172/412/546 px columns with distributed space, Privacy at x=471, and 24 px between the legal links and locale. `bottom-bar.tsx` now uses these columns at the existing desktop breakpoint; payment space can contract and the legal group can wrap.
- Local production at 1728 px: Privacy moved from x=672.44 to x=471.00, preserving the 24 px gap. Tablet and mobile element bounds were unchanged. Opened and closed the locale picker without horizontal overflow at 1728, 834, and 430 px.
- Local Shopify response fixtures rendered ordered labels and original destinations with three and two valid links, and no Follow row with zero links. Mobile opened and closed the populated group. No Shopify or Studio changes.
- Format, lint, typecheck, test (270 passed), build, and `git diff --check` passed.
