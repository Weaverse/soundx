# Work log

## 2026-12-14

- Confirmed the target branch and inspected the existing cart page, cart handlers, Standard Actions script, Studio canvas, and PDP flow. Used the supplied Figma review measurements.
- Added the root provider and drawer, progressive header link, shared cart session, editors, settings, and permanent business-logic regressions.
- The installed Hydrogen store can fold the submitted note into its visible state. Drawer success therefore requires a subsequent settled session read. Both surfaces continue to use the existing cart mutation forms.
- Ran `bun test tests/cart-drawer.test.ts tests/cart-studio.test.ts tests/main-product.test.ts`. All 14 tests passed. The Studio fixture logged its intentional failed composition request. The PDP cart fixture exercised the session endpoint with mocked Shopify responses.
- Ran Biome on 25 changed TypeScript, CSS, and fixture files, a scoped `tsc --noEmit` check using installed Next.js declarations, and `git diff --check`. All passed.
- Browser verification, live Shopify and Studio behavior, and full repository checks remain with the orchestrator. The changes are unstaged.

### Acceptance pass

- Consolidated Drawer and page traffic on Hydrogen's existing `/api/cart`
  endpoint. Corrected the mobile right edge to follow the visible viewport,
  matched the Figma quantity/Remove column and editor dimensions, and kept
  the streamed cart heading visible without JavaScript.
- Compared Figma 1216:6467, 1279:13105, and 1279:13250 with Chromium at
  1728, 834, and 430 px. Drawer widths were 480/480/380; Summary padding
  was 24/20/20. Note and Discount were 222/159 px tall without feedback,
  with 108/45 px fields and 49 px buttons. Used actual Shopify merchandise
  and the five supported marks, not the design's sample amounts or Giftcard.
- Actual Shopify requests: added products, settled rapid quantity changes,
  removed the last line after its exit, saved a note and saw it on `/cart`,
  and kept an expired code's draft. Confirmed actual Standard Actions
  opening, two-layer Escape and focus restoration, backdrop dismissal,
  no transitions under reduced motion, and a native no-JavaScript quantity
  update. Chromium's touch viewport was reduced to 280 px to check that the
  editor submit stayed reachable; no physical mobile keyboard was tested.
- Isolated browser response fixtures verified a rejected note preserves
  the draft, a matching applicable code closes its editor, $20 shows
  $29.00 remaining, and $49 with an applicable code shows neutral
  checkout copy. These were not live Shopify discounts or rates.
- Read the demo Shopify Admin without changes: the active automatic Free
  Shipping discount showed a $200.00 minimum and no combinations, and the
  product discount code was expired. The USD Storefront catalog had no
  purchasable $20 or $49 combination. Real $26 and $52 carts provided
  Shopify Checkout URLs but both reached the password page. No live
  eligibility or shipping rate after address entry was verified.
- Live Studio exposed the enabled progress switch and threshold 49. The
  existing Sample cart showed two lines, a disabled note Save control, no
  mutation forms, and the Collection Showcase. No Studio content was saved.
- Final `format:check`, `lint`, `typecheck` including GraphQL, `test`
  (239 passed), `build`, and `git diff --check` passed. No commit or push.

### Issue #6 follow-up

- Changed the default USD threshold to $200 and kept saved overrides.
  Added a transparent in-drawer click target and guarded start and release
  handling for sheet dismissal on the native modal backdrop.
- Added the off-by-default Giftcard setting, shared sheet and masked rows.
  The registered Hydrogen POST handler uses the cart cookie, checks applied
  IDs and returns a sanitized no-store result. Confirmed mutations refresh
  the root Hydrogen provider.
- Ran the focused cart drawer, gift card endpoint and Studio fixture tests
  (6 passed), scoped TypeScript and GraphQL document checks, Biome on
  16 files, and scoped whitespace checks. The Studio fixture logged its intentional
  composition load failure.
- Browser and full repository checks for this follow-up remain with the
  orchestrator. Live Shopify gift card behavior, the saved Studio shipping
  threshold, and Announcement Bar copy are pending read-only or fixture
  verification. No live Studio or Shopify Admin edits were made.

[Issue #6](https://github.com/Weaverse/SoundX/issues/6)

#### Follow-up acceptance

- Read the Weaverse project configs and Studio without writing. Both draft
  and published thresholds are $400; the live test cart showed $374 remaining
  on a $26 subtotal. Announcement Bar still displays “Free Express Shipping
  on orders $49+”. Set both merchant values to $200 before publishing to match
  Shopify; the new code default does not replace a saved override.
- In production Chromium with an isolated Storefront API fixture, $171 left
  $29.00, $199.99 left $0.01 (99.995%), and $200 showed neutral checkout copy
  and 100%. Gift cards did not alter subtotal or shipping progress.
- Verified the Giftcard sheet against Figma 4034:59568: 480 × 159 px at desktop,
  16 × 20 px padding, and 45 px / 49 px input and Apply. The mobile drawer
  measured 380 px at 430 px viewport width. Verified 300 ms sheet motion and
  disabled transitions under reduced motion. Apply remained in view and
  reachable by Tab with an emulated 220 px visual viewport; no physical
  mobile keyboard was used.
- Desktop verified the first outside click closes each sheet, cannot activate
  the Drawer close control underneath, and restores trigger focus. The
  subsequent backdrop click or Escape closes the drawer. Touch emulation
  exposed a native light-dismiss focus loss; handling that same guarded
  click on the drawer explicitly restored focus to the header Cart link.
- Fixture verified invalid, duplicate, and no-op responses keep the draft.
  Two cards rendered masked with $25.00 and $10.00 amounts, opening the
  drawer again preserved both, and removing the first on `/cart` left the
  second visible on both surfaces after reload. The route fixture also
  verifies empty-error no-op, case-insensitive duplicate, and safe failures.
- Live Shopify: real cart had one $26 item. The invalid add returned the
  theme's sanitized 422, no code in the response, and zero applied cards
  before and after. An unknown remove ID returned 409 without mutation.
  No usable test gift card code was available; no live application, removal,
  payment, or checkout-rate success is claimed.
- Final `format:check`, `lint`, `typecheck` including GraphQL, `test` (240
  passed), and `build` passed. No commit, push, Studio config write, or publish.

#### Editor feedback follow-up

- Extracted the Order Note feedback markup into a private component shared
  by Note, Discount Code, and Giftcard. Added localized mutation outcomes
  and preserved existing local validation messages and field associations.
- Confirmed Apply now leaves the originating sheet open with inline success
  and clears the submitted code while preserving a newer draft. Feedback
  is local to the keyed editor and hidden while the sheet is closed or
  its result is pending.
- Browser verification and repository checks remain with the orchestrator.

- Production Chromium with an isolated Storefront API fixture passed success
  and error for all three editors, including a discount returned as not
  applicable and a Giftcard mutation that did not add a card. Each editor only
  showed its own feedback. Computed spacing, typography, color and check/error
  icon matched the pre-refactor Note in all six cases.
- Rejected drafts and the existing validation copy were preserved, successful
  codes cleared, and both removal actions persisted. A late Note response
  updated the cart without notifying Giftcard or the reopened Note editor.
  At 320 px the longer Giftcard error wrapped with Apply in view, and Escape
  returned focus to the Giftcard trigger after success. No live mutation ran.
- `format:check`, `lint`, `typecheck` (including GraphQL), `test` (243 passed),
  and `build` passed. No commit or publish.
