# Plan

1. Read the four Customer Account environment variables and distinguish missing,
   partial, and complete configuration. Verify these cases with synthetic values.
2. Create the Hydrogen customer session from the store and client IDs. Verify
   it is initialized on demand and reused on subsequent calls.
3. Implement request-scoped session storage using encrypted cookies. Verify
   storage, recovery, and deletion with synthetic data.
4. Register the login, authorize, refresh, and logout handlers with the
   writable session manager. Preserve personalized response headers.
5. Add a minimal `/account` screen with a sign-in link and a signed-in state
   with a sign-out action. Verify both through Shopify-hosted authentication.
6. Implement the approved My Account dashboard and verify the shopper and
   Studio paths. The Claude handoff supplies the desktop, tablet and mobile
   frames. The dashboard frames do not document the editor form layouts.

## Step 6 implementation

- The reviewed desktop frame (1380:13573) uses a centered 910 px column.
  Tablet (1380:13675) uses 24 px gutters and two columns, and mobile
  (1380:13777) uses 20 px gutters and a single column. Use existing tokens,
  2 px mobile card corners, and the existing header and footer.
- Show two recent orders with independent cursor navigation. Display the
  first product title, a count of other product lines when the line list is
  complete, the order number, localized date, fulfillment status and a
  validated HTTPS link to Shopify's hosted order status page.
- Display names and email, and edit the names only. The account API has no
  password field. Use native modal dialogs for editing the profile, adding or
  editing an address, and confirming removal.
  Prefer Shopify's formatted postal text and put the default address first.
- Keep Shopify reads and mutations server-only and request-scoped. Keep
  the document, RSC and mutation responses private and no-store. Preserve
  pagination on the one-shot refresh return. Verify the action origin,
  session, address ID shape, bounded input and mutation payload.
- Pass only allowlisted Studio selectors to the theme settings loader and
  bypass customer and cart reads on account preview URLs. Scope Studio to
  the existing global settings.
- Reuse `compactRadius` (8 px for Figma's wide cards), `buttonRadius`
  (16 px for Add new address), and `headingFont` / `uiFont` (Inter) plus
  `bodyFont` (Open Sans) from the Figma styles. Reuse `colorBackground`
  (#FFFFFF), `colorTextMain` (#424242), `colorTextSubtle` (#A5A2A7),
  `colorBorderSubtle` (#E6E2E8), `colorBorderPrimary` and
  `colorPrimaryBackground` (#262627), and `colorTextInverse` (#FAFAFA)
  through the existing theme palette. The account frame is capped at
  910 px by design; do not add a second Page width control.

## Issue #6 Task 2 popup follow-up

Claude's approved review measured six standalone popup nodes in Figma file
`oJ1u6eu6ZPxP9FY3BFcipu`. The nodes establish card sizes and internal
spacing. The accepted viewport mapping uses the existing 768 px breakpoint.

| Popup | Wide Figma node | Narrow Figma node |
| --- | --- | --- |
| Edit Account | `1380:15758` (446 × 412 px) | `1380:15836` (360 × 412 px) |
| Edit Address | `1380:15777` (446 × 690 px) | `1380:15855` (360 × 690 px) |
| Add New Address | `1380:15806` (446 × 690 px) | `1380:15884` (360 × 690 px) |

- Center the shared native dialog for these three flows. Cap its width at
  360 px below 768 px and 446 px from 768 px, with at least 16 px viewport
  clearance where space permits. Use 12 px top and 24 px side and bottom
  padding, the medium radius (Figma 16 px), and a 53 px minimum header with
  H6 typography and a 20 px close glyph.
- Use one column, a 16 px header-to-form gap, 49 px field and action
  heights, and 12 px gaps between fields and between actions. Keep
  right-aligned actions in flow with 10 px top padding. Let the dialog
  height follow content and scroll within the visible viewport, including
  when the keyboard reduces available height.
- Edit account shows First Name and Last Name. Email stays on the
  dashboard. Edit and add share the existing typed address fields,
  including optional company, second line, and region code, with prefills
  for edits and the existing default address logic. Use real labels with
  visible placeholders, keep country and phone guidance, and use the shared
  checkbox. Use Cancel and Save for edits and Cancel and Add for creation.
- Preserve pending, failure, and draft behavior, plus server authentication,
  no-store, validation and mutation contracts. Remove confirmation retains
  its existing presentation. Popup settings and Studio authoring are out of
  scope.
- Compare both widths in the browser and verify short-viewport scrolling,
  focus return, Escape, and clean reopening. Use a fixture to verify
  address prefills, default status, pending protection, persistence, and
  recoverable failures for all three flows. Keep real Shopify smoke testing
  read-only unless a dedicated write-test customer is available.

Files touched are `src/app/account/account-editor.tsx`,
`src/app/account/account.css`, `src/lib/i18n/static-content.ts`, and this
spec's plan and work log.

## Issue #6 My Account motion

- Keep Sign out as a native `POST /account/logout`. Press feedback uses the
  existing 150 ms control duration and does not delay submission or redirect.
  Do not add a pending label or client-side navigation.
- Fade the shared editor and its backdrop in and out with the 300 ms panel
  token. Keep the native dialog modal and scrollable until exit finishes.
  Close and restore focus before refreshing on success; focus the Address
  Book heading if the removal eliminates the opener. Failed submissions
  stay open with the draft unchanged. Reduced motion skips animation.
- Claude compared the three local theme clones: Forward (`65900ed3`,
  `src/components/account-shell.tsx`) uses native logout with no press
  feedback; its account editors are separate routes. Pilot (`21e920c0`,
  `app/routes/account/layout.tsx`) uses an enter-only Radix route modal and
  prevents close autofocus. Aspen (`049a7178`,
  `app/components/customer/outlet-modal.tsx`) fades in its overlay and slides
  in its panel, with no exit before route navigation.

Files touched: `src/app/account/account-editor.tsx`,
`src/app/account/account.css`, and this spec's plan and work log.

## Implementation references

- Shopify documents customer-scoped address IDs, the default-address flag
  and E.164 phone numbers. [Customer Account address mutation](https://shopify.dev/docs/api/customer/2026-10/mutations/customerAddressUpdate)
- Forward `65900ed310642634d5d66359783f703ba6b31dfd`:
  `src/lib/account/account-view.ts`, `src/lib/account/address-actions.ts`,
  `src/lib/account/queries.ts`, and `src/components/account-shell.tsx`
  for request-scoped account access, safe POST outcomes, and native logout.
  `src/lib/weaverse/settings/layout.ts` informed the reuse of global settings.
- Pilot `21e920c0c2ce87c516a089f2aad0d543a02f8066`:
  `app/routes/account/dashboard/index.tsx`,
  `app/routes/account/dashboard/orders-history.tsx`,
  `app/routes/account/dashboard/account-details.tsx`,
  `app/routes/account/dashboard/address-book.tsx`,
  `app/routes/account/layout.tsx`, `app/routes/account/edit.tsx`, and
  `app/routes/account/address/address-mutation-queries.ts` for the stacked
  layout, card structure and name and address flows.
  `app/weaverse/settings/general.ts` and `app/components/section.tsx`
  contrast Pilot's shared width/radius with account-specific settings.
- Aspen `049a71786324c351b7692b39857e482fdb4d541d`:
  `app/sections/account/index.tsx`, `app/sections/account/details.tsx`,
  `app/sections/account/orders.tsx`, and
  `app/sections/account/address-book.tsx` for subcomponent boundaries and the
  default address badge. SoundX keeps the page in the App Router.

## Verification and deferred work

- Production HTTPS fixtures verified separate shopper sessions, private
  no-store HTML and RSC, failed reads, refresh, native logout, order paging,
  and profile/address writes. Browser geometry matched all three frames.
  Live Studio exposed the reused global Settings on its existing canvas;
  the account preview inherited those theme tokens without loading shopper data.
- Live shopper authentication, hosted order details, and real profile and
  address writes require a test customer. The order detail frame 1380:13915
  and cart buyer identity are outside the dashboard scope.

## Files touched in step 6

- `src/app/account/` dashboard, editors, navigation, actions and styles
- `src/lib/storefront/shopify/customer-account-{access,dashboard,mutations}.ts`
- `src/app/layout.tsx`, `src/proxy.ts`,
  `src/lib/weaverse/{server,studio-params}.ts`
- `src/components/{header/index,icon}.tsx`,
  `src/lib/i18n/static-content.ts`
- `tests/customer-account-dashboard.test.ts`,
  `tests/fixtures/customer-account-dashboard.mjs`

## Files touched in step 1

- `src/lib/storefront/shopify/env.ts`
- `.env.example`
- `.env.local` (ignored local configuration)
- `tests/customer-account-config.test.ts`
- `tests/fixtures/customer-account-config.mjs`

## File touched in step 2

- `src/lib/storefront/shopify/customer-account.ts`

## Files touched in step 3

- `src/lib/storefront/shopify/customer-account-cookie.ts`
- `src/lib/storefront/shopify/customer-account-session.ts`
- `tests/customer-account-session.test.ts`
- `tests/fixtures/customer-account-session.mjs`

## Files touched in steps 4 and 5

- `src/proxy.ts`
- `src/lib/storefront/shopify/customer-account-routes.ts`
- `src/lib/storefront/shopify/customer-account-session.ts`
- `src/app/account/page.tsx`
- `src/lib/i18n/static-content.ts`
- `tests/customer-account-routes.test.ts`
- `tests/fixtures/customer-account-routes.mjs`
