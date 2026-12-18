# Work log

## 2026-12-18 — implementation and production retest

- Confirmed branch `codex/issue-7-production-readiness`, base `3a51957b16b70fd78156398e136f5de863ab9490`, with other local changes. Built and ran a mirror of the dirty worktree without changing store or Studio settings.
- Live Shopify Quietform Onyx / 6 months: US 1 / USD 199 → VN 0 / VND 0 → US 0 / USD 0. Both cart surfaces showed the affected product and Remove and blocked Checkout at zero. Removing the zero-quantity row returned HTTP 200. The store did not silently add the product again.
- The SoundX Gift Card $50 variant (a product, not applied gift-card credit) was purchasable in both markets. Its quantity stayed 1; the confirmed subtotal changed USD 50 → VND 1,332,013 → USD 50. Both controls disabled during a held market request and recovered on confirmation. Live Checkout handoff ended at the shop password page; no order summary or payment details were accessible.
- A Shopify transport fixture reduced one line from two units to one and dropped a second line. The cart showed separate notices after navigation and kept Checkout enabled for the remaining item. Gift-card pending/revalidation and market mismatch remain covered by repository fixtures.
- Chromium verified Search Enter and Escape, narrow Comparison scrolling, and drawer sale prices. Add to Bag kept keyboard focus during Shopify success and a fixture HTTP 503. Repeated activation issued one POST for the live case and one intercepted POST for the error case.
- Across three cold-browser Lighthouse mobile runs per URL, median simulated LCP remained above 2.5 s: Home 35.78 s, Headphones 4.18 s, Voyage 45 6.36 s. CLS was zero and median TBT was 61 / 2.5 / 0 ms. Request discovery remained the largest phase in the sampled unthrottled traces; no performance optimization was included in this fix.
- Lint, typecheck (including GraphQL), 270 tests, production build, and `git diff --check` passed. Repository formatting still flags one pre-existing Collection loader indentation at line 69, unchanged.

## 2026-12-18 — performance follow-up

- Compared three cold Chrome profiles per route in local production mode:
  Chrome 159, Lighthouse 13.9, mobile 412 × 823 at 1.75×, simulated 150 ms
  RTT / 1,638.4 kbps / 4× CPU. Median LCP was 35.78 → 3.81 s on Home,
  4.18 → 6.16 s on Headphones, and 6.36 → 5.68 s on Voyage 45. Median CLS
  was zero on all routes. Transfer fell from 11.50 to 2.21 MB on Home.
- Home's first slideshow request was high priority. The selected asset was
  ~63 KB, down from 1.72 MB. Two other slideshow requests (~3.54 MB together)
  were absent until interaction. Browser checks confirmed one initial
  request, working slide selection, and one responsive source per viewport
  with separate merchant artwork in a fixture. The remaining ~2.15 s
  discovery phase precedes receipt of the Home composition.
- Collection Chrome CDP showed a single 750 px hero request at high priority
  (mobile, 372 CSS px); the distinct 320 px tile was still allowed. The median
  gap before the end of the HTML stream rose from ~1 to ~57 ms. Even so, lab
  LCP regressed, including a paired control (4.39 → 5.69 s); the first final
  set saw two slow Shopify CDN deliveries (494/565 ms vs 103–111 ms before).
  The paired median actual trace paint improved from 733 to 524 ms; do not
  treat the smaller image or that trace as a passing simulated LCP result.
- Verified live Headphones price sort and a $200 filter (8 → 3 products),
  catalog Load More (16 → 32), and USD/VND prices in Collection and PDP.
  Headphones had no next page (8 products).
- Voyage's lead request started at 368 ms instead of 1,155 ms. Optional
  section data delayed paint after the image loaded. The repeated server
  samples took 98 ms for Shopify product selection, 108 ms for Weaverse,
  107 ms for demo data, 289 ms for similar products, 94 ms for the
  directory, and 286 ms for reviews (parallel within each stage).
  Chrome showed the skeleton before content on direct navigation and
  Collection → PDP under 400 ms / 50 KB/s throttling. Quietform Pearl and
  Onyx each requested one matching lead image; US Add to Bag returned 200,
  quantity one, with focus retained.
- Production preview requests returned `private, no-store` and
  `X-Robots-Tag: noindex, nofollow`. No draft or published Studio content
  was changed. Lint, typecheck, 270 tests, build, and `git diff --check`
  passed. `format:check` still reports only the existing whitespace in
  `src/sections/collection/loader.ts:69`.

## Collection decision — responsive hero and independent rail

- Retained variant D from the four-build comparison. The runtime change in
  this follow-up is limited to the mobile rail placeholder: reserve two title
  lines and use the same line height and panel padding as the rendered rail.
- With only the directory delayed by 1,500 ms in an isolated production
  build, Chrome at 412 × 823 CSS px recorded the products section at
  y = 728 px before and after the rail swap at scrollY = 0. All 93 sampled
  frames stayed at y = 728 px; the previous build moved from 706 to 728 px.
  Placeholder and loaded section heights both measured 341 px; the hero and
  eight products were already rendered while the directory was pending.
- Production build, the Collection Hero and Collection Navigation tests,
  and Biome check on the edited stylesheet passed. The delay is not in the
  worktree; Home, PDP and its loading skeleton were not changed.
