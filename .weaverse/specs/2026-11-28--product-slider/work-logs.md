# Work log

## 2026-11-28 — Product Slider implementation and verification

Implemented the Product Slider with one nested Banner and individually ordered product pickers. The server loader extends the shared Shopify card query with product tags. Added opt-in heading and text color props to ProductCard and ProductRating; other callers retain their existing defaults.

Verified in the authenticated Home draft that Add section created the Banner, its two text blocks, and a selectable blank Product. Add item offered Product under the section and Heading under Banner after deleting the original Heading. Verified Banner color updates both text blocks, explicit Banner H3 is 44px, and shared product title H6 is 26px. Selected SOUNDX Quietform and SOUNDX Arc One SE, changed the displayed slide via click, Space, and 145px touch swipe, and verified reduced motion turned off the 350ms animation. Swatching Arc One SE from Carbon to Chalk changed its image and stock status; both real variants are $219.00. Reordered the products, saved the draft, and reopened it with the same order, product IDs, and edited heading. Removed the QA section, saved, and reopened the restored Home draft. Nothing was published.

Measured these section heights at 1728/834/430px: 907.75/728.5/1309px. Banner widths were 689.5/382.5/390px, card widths 339/342.5/390px, and card heights 526/525.5/577px (1px shorter than the Figma sample). Desktop is deliberately centered, rather than reproducing Figma's asymmetric margins. The three viewports all showed one whole card and 27 × 6px pagination bars at 4px intervals, with a 40px gap from card to pagination.

SDK rendering tests verify the nested preset, merchant deletions, blank and missing Shopify records, authored slider order, link fallbacks, sale pricing, Best Seller badges, and text color overrides. The tested catalog products had no online-store URL; their correct `/products/{handle}` fallback is currently an HTTP 404 on local SoundX because this branch has no product detail route. Live verification covered equal-price variants; sale rendering is fixture-covered.

The running development server served the previous sample image during server rendering after hot reload. The isolated production build returned the updated image in both SSR and the browser, with no hydration errors. The existing development server was left running.

Formatting, lint, TypeScript and GraphQL typecheck, all 161 tests, production build, and diff whitespace validation passed.

## 2026-12-07 — Issue #5 Time limited sale

Implemented the Carousel layout within Product Slider for the PDP design approved from Figma nodes `1181:14751`, `1236:10829` / `1236:10834`, and `1236:11577`. Carousel uses the same Banner and Product block IDs and loader. Its header and Banner copy are edited on their existing parent items. The track keeps the visible cards mounted, and Studio selection scrolls the selected card horizontally. Carousel opts into sale-price styling when a real compare-at price is present. The shared swatch formatter checks currency before returning compare-at pricing.

Added renderer cases for Carousel and legacy layouts, blank and invalid CTA targets, authored content and media, regular and sale cards, and ordering, visibility, stale references and blank Studio blocks. OMP owns the watch binary, integrated checks, and browser and Studio verification. No repo checks or browser verification were run for this implementation pass.

Verified the original Figma watch fill (shared by tablet and mobile), trimmed its transparent margins, and converted it to a 640 × 728 WebP. The default asset is visible at 834 and 430 px and hidden on desktop.

Chromium rendered a local SDK composition with seven products resolved through the live Shopify slider loader. At 1728/834/430 px it showed 4/1/2 whole cards of 219.33/219.33/181 px with no next-card preview or page overflow. The banner widths were 362.66/546.67/382 px. View all moved to a separate row on mobile. Previous/Next, Space/Enter, native touch swipe, reduced motion, and the no-overflow controls were exercised. Carousel settings, link validation, hidden/deleted items, and compare-at prices were verified using SDK-based fixtures. The legacy Pager screenshots were byte-identical before and after.

The real PRODUCT Studio template offered Product Slider under Add section but had no saved Slider instance; no draft was changed. The production PDP and SDK Section Preview rendered successfully. Format, lint, TypeScript/GraphQL, all 229 tests, production build, and `git diff --check` passed.

## 2026-12-08 — Collection-backed Time limited sale

Implemented the approved Carousel follow-up on the existing Product Slider. The server-only root loader reads the selected Collection. The loader and pagination API use the same listing slice with Shopify's default order and metafield ratings. Carousel uses collection products and keeps legacy Product blocks available to Pager.

Added interaction-triggered pagination with GID deduplication, repeated-cursor protection, boundary retry, and cancellation when the source changes. The fixtures exercise the real SDK renderer on two PDPs sharing an authored template, the collection and revalidation handlers, three catalog pages, and compatibility with saved Pager and Banner settings.

The supplied Figma SVG replaces the default watch artwork. The previous image file remains available for any saved instance that chose it explicitly. Chromium confirmed that a custom image covers a saved solid color, and removing it returns to that color or the default gradient. Within the rendered text boxes, the untreated white copy measures 2.35–2.63:1 against the gradient. The default copy has a scoped dark outline (15.12:1 between solid outline and white fill); this is not an accessibility audit.

At 1728/834/430px Chromium showed 4/1/2 full cards at 219.33/219.33/181px, with 20px gaps and no page overflow. The tablet heading starts at x=32px. The mobile View all link starts at x=24px and sits 8px below the heading. Native touch and keyboard moved the track without navigation. The 37-product HTTP fixture verified a failed cursor, retry, 16 → 31 → 37 unique products in order, backward movement, retained swatch state, and unchanged PDP URL and vertical scroll. Local SDK revalidation returned three products for a changed selection, and a browser composition switch with the same section ID cancelled an in-flight append and reset the track. Both saved Pager product picks were still selectable. The actual Studio Inspector was not edited; no published collection currently has more than 16 products.

Formatting, lint, TypeScript and GraphQL typecheck, all 230 tests, the production build, and `git diff --check` passed.

## 2026-12-24 — Live rating on Slider cards

Inspected Figma nodes `1542:15990`, `1569:16336`, and `1582:17301` in Dev Mode. All use the same 16 px stars and put the rating/count between title and price. Kept the shared ProductCard rating row and its fractional fill; `(2)` is not a data default.

Pager, initial collection Carousel cards and paged cards prefer Shopify `reviews.rating` and `reviews.rating_count`, then read the Judge.me preview badge. An explicit zero from the provider produces five unfilled stars and `(0)`; unavailable data does not. Other rating surfaces retain their existing empty-state behavior. The collection-slider fixture covers Shopify priority, a positive fallback, a confirmed zero, a provider failure and an appended page.

Local Chromium at 1728, 834 and 430 px confirmed that both real cards render five 16 px stars and place the count below the title and above price. Arc One (4.67/5, three published reviews) used Shopify in a temporary local composition; Pulse Mini (0) used an explicit Judge.me badge result on the authored Home slider. Local Judge.me list reads confirmed both counts. The deployed `/api/product-reviews` endpoints returned 503 for both products; this status alone cannot distinguish missing config from provider failure, and it is not a zero count. No production settings or Newsletter behavior changed.

## PR #61 review — Explicit Shopify zero

- Fixed [the Product Slider review finding](https://github.com/Weaverse/soundx/pull/61#discussion_r5043319979) by treating a Shopify count of `"0"` as a valid zero without requiring a score. Pager, initial Carousel cards and the pagination API share the same resolver; other ProductCard consumers retain their prior behavior.
- The fixture renders five unfilled stars and `(0)` on each path, with Judge.me seeded with a conflicting positive aggregate and with it returning 503. Neither run calls Judge.me for the zero-count products. Existing positive Shopify ratings, a blank count, and a missing count still exercise their original precedence and fallback paths. All 271 tests passed on the review branch.
