# Work Log

## 2026-12-14

- Added the server-only configuration reader and documented the variable names.
- Removed four empty duplicate declarations from the ignored local environment
  file and verified the Next.js environment loader resolves all four values.
- Scoped Biome check, TypeScript and GraphQL checks, all 241 tests, and the
  scoped `git diff --check` passed.
- Recorded the requested minimal account screen for local authentication
  testing before the Figma design pass. Live authentication remains pending.
- Added the server-only `getCustomerSession()` factory. A probe with the
  installed Hydrogen SDK confirmed that the factory returns `null` without
  account settings, initializes with the local configuration, and returns the
  same instance on subsequent calls.
- Scoped Biome and diff checks, TypeScript and GraphQL checks, and the Customer
  Account configuration regression passed. Cookie storage and the callback
  remain pending.
- Added the request-scoped writable session manager and adapted the encrypted
  cookie helper from Forward `65900ed` (`src/lib/account/session-cookie.ts`).
  SoundX uses a separate cookie name and key derivation context. The manager
  writes Secure, HttpOnly, SameSite=Lax cookies.
- The session regression verified encrypted round-trip, deletion, tamper and
  expiry handling, rejection with a different key or duplicate cookies, and
  oversized cookie handling. Scoped Biome and diff checks, TypeScript and
  GraphQL checks, and all 242 tests passed. Live login awaits route wiring.
- Registered the four Customer Account protocol routes in the proxy. The
  configured HTTPS origin controls OAuth redirects. The proxy returns the SDK
  response with its cookie and cache headers.
- Added the minimal `/account` screen. It reads the session without write
  access and uses native sign-in navigation and a native logout form.
- Formatting, lint, TypeScript and GraphQL checks, `git diff --check`, and all
  243 tests passed. The route regression verifies the token exchange and
  subsequent session with a synthetic Shopify response, a rejected callback
  without a pending login, and same-origin logout.
- Probed the existing local HTTPS server on port 3001. `/account` returned the
  sign-in link and `no-store`. `/account/login` returned a `303` to Shopify,
  the registered callback URI, and a Secure HttpOnly pending-login cookie.
  The email-code flow and Shopify-hosted logout still require a real customer.
- The default Turbopack production build passed outside the restricted process
  sandbox. A temporary production server confirmed the account page and
  `no-store` response, the Shopify login redirect, and the secure pending cookie.
- Reproduced the development prerender error on `/account` with a synthetic,
  valid encrypted session cookie. Added `await connection()` in the `AccountAccess`
  Suspense subtree before reading cookies. Retested over local HTTPS and confirmed
  the page returned 200 with the signed-in state, `no-store`, and no new time
  prerender error. Scoped Biome, TypeScript and GraphQL, and the three Customer
  Account tests passed.

### Task 2 dashboard

- Implemented the reviewed My Account layout, using the current storefront
  shell and Theme Settings. Compared the dashboard styles with the supplied
  desktop and mobile design rasters, including the stacked profile labels.
- Added request-scoped account reads, independent cursor navigation, and a
  single refresh redirect that keeps the selected pages. Kept Shopify order
  links native and added profile and address actions with bounded fields,
  same-origin checks, and safe error outcomes.
- Kept the account canvas read-only in Studio, with global theme settings,
  allowlisted selectors, and no customer or cart read. Preserved the existing
  Customer Account protocol routes.
- Scoped Biome, TypeScript (`tsc --noEmit --incremental false`), GraphQL
  document validation, the dashboard and OAuth regression tests, and
  `git diff --check` passed. The fixture checks per-customer access,
  canonical origin, no-store for Shopify requests, sanitized failures,
  address ownership and mutation confirmation, and the one-shot refresh return.
- Full repository checks, live browser comparisons at all three viewport
  widths, and fixture editor and Studio interaction checks remain for the
  integration pass. Live Shopify customer sign-in and writes remain unverified.

#### Task 2 acceptance

- Compared production Chromium and Figma at 1728, 834, and 430 px.
  Measured content widths 910, 786, and 390 px, card columns 2/2/1,
  card radii 8/8/2 px, the 44 px title, and 140 × 142 px thumbnails.
  Design differences are the existing theme background, real-data text
  and image variation, pagination only when more orders exist, and no
  Password row for Shopify's passwordless Customer Account API.
- Verified on the fixture: order pagination and safe HTTPS order URLs;
  name save and failed draft retention; address prefill, create, edit,
  setting the default, and confirmed removal. Removal returned focus to
  Address Book. The live Shopify CDN served the requested 280 px thumbnail.
- Confirmed separate synthetic customers, empty and failed GraphQL states,
  private no-store HTML and RSC, an expired session's single refresh
  redirect, and native POST logout with session deletion. The same-origin
  referrer policy preserves the POST origin while suppressing off-origin
  referrers. No Shopify access token or raw provider error was rendered.
- Read-only live Studio showed inherited compact radius 8 px, merchant
  button radius 14 px, Page width 2000 px, and Inter/Open Sans. `/account`
  displayed the privacy notice with no customer data, form, or editable
  section. No settings were saved. The configured local signed-out route
  redirected to Shopify, but the real email-code flow and writes were not run.
- Final `format:check`, `lint`, `typecheck` (including GraphQL), `test`
  (244 passed), `build`, and `git diff --check` passed. No commit or push.

#### Live dashboard compatibility fix

- On the correctly configured HTTPS storefront, Shopify returned HTTP 400 and
  GraphQL code `undefinedField` for `LineItem.legacyFee` after customer login.
  The prior fixture accepted this selection, so the signed-in dashboard test
  passed without exercising the live schema.
- Removed the field and its dependency from the order card. The existing
  customer session successfully loaded the live dashboard data after the fix.
  Removed the temporary diagnostics. The fixture now rejects the unsupported
  selection with the same HTTP status and GraphQL code.
- Formatting, lint, TypeScript/GraphQL, all 244 tests, the production build,
  and `git diff --check` passed.
- For the Issue #6 wrap-up, record this as a post-login GraphQL schema
  mismatch. An HTTP 200 page shell and a working Shopify redirect cover
  different steps from loading the dashboard. Verify the signed-in read against
  the real Shopify API before treating a fixture pass as integration evidence.

#### Things to know for the Issue #6 wrap-up

- Follow the signed-in request all the way from the page to Shopify. A rendered
  page can show a generic retry message even when its upstream GraphQL request
  failed. Capture the upstream HTTP status, GraphQL code, and field to diagnose
  that case while keeping account data server-side.
- Check fields against the live Customer Account API for the configured version.
  `LineItem.legacyFee` passed local checks but returned `400 undefinedField`
  against Shopify. Removing it and exercising the same signed-in session
  confirmed the fix. Keep the corresponding failure in the fixture.

#### Issue #6 Task 2 popup follow-up

- Implemented centered, single-column profile, edit-address, and
  add-address dialogs with content-driven height and in-flow actions.
  The shared modal uses the review's measured 446 px and 360 px widths,
  12/24/24 px padding, 53 px header, 16 px header-to-form gap, and 49 px
  field and button heights. The plan records all six measured Figma nodes.
- Applied the approved differences from the mockups. The profile includes
  only the two name fields, the address forms retain all supported fields
  and useful hints, and the shared checkbox shows an actual checkmark.
  Inputs use accessible labels and placeholders without decorative arrows.
  Create uses Add and Adding… through the existing translation layer.
- Kept the existing server actions, default-address semantics, and Remove
  confirmation. Added visual viewport tracking to keep the editor scrollable
  when the keyboard reduces available height.
- Compared Chromium production screenshots with all six frames at 446 and
  360 px. The name-only form is shorter than the mockup; the shared address
  form is taller because it retains optional fields and country/phone hints.
- At a simulated 320 × 260 px viewport, all three dialogs shrank to 288 px,
  scrolled internally, and kept the submit action reachable with Tab.
  Verified reduced motion; no physical mobile keyboard was tested.
- Verified focus restoration and fixed an asynchronous native close-event
  race that could retain the draft or leave a blank dialog if immediately
  reopened. Cancel and Escape now discard drafts even on immediate reopen.
- The isolated Customer Account fixture verified successful and rejected
  mutations for all three forms, safe errors, retained drafts on failure,
  pending protection, and reloaded profile/address/default data.
- The real signed-in Shopify storefront loaded `/account` and opened and
  closed Edit Account and Add New Address. That customer had no address to
  edit; no real Shopify form was submitted.
- `format:check`, `lint`, `typecheck` (including GraphQL), all 244 tests,
  `build`, and `git diff --check` passed. No commit or push.

#### Issue #6 My Account motion

- Claude reviewed the local Forward, Pilot, and Aspen clones. Codex used
  SoundX's existing control and panel tokens rather than copying their
  route-driven editor transitions.
- Sign out provides an immediate opacity change with a 150 ms release.
  The native POST is unchanged. Chromium observed the POST, HTTP 303,
  and signed-out UI using both mouse and Space in the HTTPS fixture.
- Chromium verified 300 ms panel and backdrop fades for all four editors,
  focus return after Cancel, Escape, and successful saves, and heading
  focus before refresh after removal. Fixed repeated Escape bypassing the
  exit via Chromium's noncancelable native close request.
- The fixture verified that all four editors stay open on failed writes
  and retain editable drafts. At an emulated 320 × 260 px viewport, Tab
  and internal scroll reached each submit button. Reduced motion skipped
  animations, including when enabled during an exit. No physical mobile
  keyboard or live Shopify write/logout was used.
- `format:check`, `lint`, `typecheck` (including GraphQL), all 244 tests,
  `build`, and `git diff --check` passed.
