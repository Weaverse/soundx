# SoundX handoff

Start with the [local quick start](../README.md). This guide covers the operating setup for [Issue #8](https://github.com/Weaverse/soundx/issues/8). The release handoff below records the build verified in Task 4, not a claim that the Production alias or Studio revision is unchanged today.

## Phase 1 release handoff

- **Draft:** SoundX — proposed, pending approval. Proposed version `0.1.0`, tag `v0.1.0`, pending approval. [Release notes](release-notes.md) explain the proposed tag.
- **Verified Production:** [sound-x.vercel.app](https://sound-x.vercel.app), source `main`, SHA [`fda06210c49f72146aad991ae21587e976834a11`](https://github.com/Weaverse/soundx/commit/fda06210c49f72146aad991ae21587e976834a11) ([PR #53](https://github.com/Weaverse/soundx/pull/53)). The [Task 4 QA report](../.weaverse/specs/2026-12-18--production-readiness-handoff/plan.md#issue-8--task-4-production-verification), recorded in `bc8839c`, includes the desktop/mobile Shopify Order Summary and discount passes. The test stopped before placing an order.
- **Owners:** @HoangHuy1305HP prepares the release; [@hta218 approved the technical handoff for merge in PR #53](https://github.com/Weaverse/soundx/pull/53#pullrequestreview-6452745106); @imsinhp owns design sign-off. Technical approval for merge is not final release approval.
- **Runbooks:** [Studio QA checklist](../.weaverse/specs/2026-12-18--production-readiness-handoff/studio-qa-checklist.md) · [Shopify and Weaverse](#shopify-and-weaverse) · [Environment variables](#environment-variables) · [Integrations](#integrations) · [Deployment](#deployment).

| Open item | Status and owner | Close when |
| --- | --- | --- |
| Name and version/tag | **Pending approval** — @HoangHuy1305HP and @hta218 | Record the approved public theme name and first version/tag in Issue #8 before tagging the approved build. |
| [Design Review #9](https://github.com/Weaverse/soundx/issues/9) | **Open** — @imsinhp | Record final design sign-off after rechecking or resolving any release blockers. |
| Hosted Studio QA | **Partial** — @hta218 with @HoangHuy1305HP | Record results against the intended SHA and Studio revision: Shipping Note draft isolation (ST-01), Reviews editing and simulated submission (ST-02), Collection Navigation and layout stability (ST-03), remaining Slideshow/mobile checks (ST-04), Contact/Newsletter preview states (ST-05), and cart/account isolation (ST-06). Follow up on the unverified shopper focus (SF-01) and throttled PDP skeleton (SF-04) separately. |
| [Customer Account](#customer-account-setup) | **Launch decision pending** — @hta218 and deployment owner; Production account unavailable in Task 4 | Approve a deferral, or configure the registered HTTPS origin and Shopify callback, then verify sign-in, account data, sign-out, Back/reload, and session isolation on the target deployment with an approved test account (SF-03). |
| [Resend Contact](#resend-contact-delivery) | **Launch decision pending** — @hta218 with the deployment and DNS owners; no production inbox test | Approve a deferral, or verify sender DNS and target configuration, then confirm one authorized synthetic message arrives in the intended inbox with the correct Reply-To. |
| [Judge.me](#judgeme-product-reviews) | **Public reads pending** — @hta218 and deployment owner; Production returned HTTP 503 in Task 4 | Approve a deferral, or configure the reader and verify a product with published reviews and one with none on the target deployment. Keep live writes off; they require separate approval, authorized provider testing and a deployment-wide rate limit. |

**Already deferred:** [PR #52 approved deferring Newsletter signup](https://github.com/Weaverse/soundx/pull/52#pullrequestreview-6430437320). Task 4 confirmed the unavailable notice and no signup controls in both published placements. The ST-05 Studio check remains separate.

## Shopify and Weaverse

1. In Shopify Admin, open **Sales channels → Headless** and create or select the intended storefront. For an existing Hydrogen channel, use the corresponding storefront's API settings there. In **Storefront API** settings, obtain its public and private Storefront access tokens and confirm the API has the needed access. Publish the intended products and collections to that storefront's sales channel; publication to the Online Store alone does not prove visibility in the headless catalog. See Shopify's [Storefront API setup](https://shopify.dev/docs/storefronts/headless/building-with-the-storefront-api/getting-started).
2. Install or open the [Weaverse app](https://apps.shopify.com/weaverse) in the same Shopify store. Select the SoundX project for that store, or have the project owner create a project for a new installation. Copy the Project ID from the project settings and configure it alongside the credentials for that storefront. This repo already contains the app and sections; do not scaffold another theme over it.
3. Start the local app using the [quick start](../README.md#quick-start). In the project's **Preview URLs**, add or select the actual origin printed by Next.js. For a hosted review, select the exact [Vercel Preview deployment](#deployment). Open Studio and verify an Outline selection and a reversible setting edit. If the resource picker is empty but the catalog check works, verify the public token, store/channel publication, and that the preview is connected to the same project.

| Owner | What to edit there |
| --- | --- |
| Shopify Admin | Products, variants and media; collection membership and images; blog posts, policies and menus; Markets, checkout, discounts, customers and orders. |
| Weaverse Studio | Page composition, template assignments, section and block settings, authored copy and media, SEO overrides, and global Theme Settings. |
| SoundX code | Next.js routes, allowed section and block types and their schemas, resource loading, cart/account behavior, navigation rendering and provider adapters. Studio cannot create an unsupported route or make an unavailable Shopify resource purchasable. |

### Navigation and images

Manage titles, destinations, nesting and order in Shopify Admin under **Content → Menus**. Defaults are `main-menu` for Header, `footer-navigation` for Footer groups, and `footer-legal` for policy/legal links. In Studio, use **Theme Settings → Header → Shopify menu handle** or **Footer → Shopify navigation menu handle / Shopify legal menu handle** to point at a different menu. Reload the preview after editing the menu in Shopify.

- **Shop by Brand:** In `main-menu`, add children under **Shop by Brand** (or the group selected in **Header → Brand dropdown menu item**). Link each child using Shopify's resource picker rather than pasting a URL. The tile reads the linked collection image, product featured image, or article image; edit that image on the Shopify resource. A URL-only item or a resource without an image still renders its title and link. There are no separate Studio brand image slots.
- **Follow:** In `footer-navigation`, add the official Instagram, YouTube and Pinterest profile links as children of **Follow**. Their labels, URLs and order come from Shopify. Missing URLs and placeholders such as `#` or a link back to the storefront Home are skipped; the whole row is hidden if none remain. The Follow heading is not a destination. The mobile disclosure opens the individual links. Do not publish sample accounts. The release demo still needs merchant-confirmed social URLs.
- The **New arrivals** link uses `/products?sort_by=created-descending` until a published collection is available. **Field notes** points to the published News blog (`/blogs/news`) until a dedicated blog exists. **Delivery** and **Returns** use the Shopify shipping and refund policy routes.

## Environment variables

Use the blank [`.env.example`](../.env.example) as the source of names. Set values in ignored `.env.local` for **Local**, or in the separate Vercel **Preview** and **Production** environments. `All` in the table means all three environments where the stated feature is needed. Restart the local server or redeploy the target environment after changing a value. Never paste values into this guide, code, Studio settings, a screenshot, or a QA log. `PUBLIC_` is not Next.js's `NEXT_PUBLIC_` prefix; do not rename keys to expose them.

| Variable | When and where | Purpose, source and exposure |
| --- | --- | --- |
| `WEAVERSE_PROJECT_ID` | Required for SoundX page composition and Studio; all | Project ID from the selected Weaverse project's settings. Used by the server to select the project; the project identity can reach the client. Not an API credential. |
| `PUBLIC_SITE_URL` | Set explicitly in Production; recommended in Preview and Local when checking canonical output | Approved public storefront origin from the domain owner/Vercel Domains. Server configuration whose value can appear in public canonical URLs, Open Graph metadata, sitemap and robots. Prefer the intended Production canonical origin even in a release Preview; do not use a temporary Preview URL as canonical. The fallback is Vercel's production hostname, then the default local origin. |
| `PUBLIC_STORE_DOMAIN` | Required for Shopify reads; all | The Shopify store's `myshopify.com` hostname from Shopify Admin, without scheme or path. Public identifier also used by Studio. |
| `PUBLIC_STOREFRONT_API_TOKEN` | Needed for Studio Shopify resource lookup; all environments used in Studio | Public Storefront token from the matching Headless/Hydrogen storefront. Intentionally exposed to Studio, unlike the private token. Not required by the server catalog client. |
| `PRIVATE_STOREFRONT_API_TOKEN` | Required for server-side Shopify reads; all | Private Storefront token from the same storefront's **Storefront API** settings. Server-only; never substitute it for the public token. |
| `SHOP_ID` | Optional Customer Account group; all account-enabled environments | Numeric Shopify shop ID, not a GraphQL GID or hostname. Shopify's Hydrogen channel configuration or the numeric ID portion of the Admin API shop record supplies it. Read server-side. |
| `PUBLIC_CUSTOMER_ACCOUNT_API_CLIENT_ID` | Optional Customer Account group; same scope as `SHOP_ID` | Public OAuth client ID from **Customer Account API → Credentials** for the same storefront. Configured on the server; presented as the client identifier in the Shopify sign-in flow. Not a client secret. |
| `CUSTOMER_ACCOUNT_SESSION_SECRET` | Optional Customer Account group; same scope as `SHOP_ID` | Generate a strong random secret with approved tooling; share it across instances of the same environment, and use separate values for Preview and Production. Server-only. Changing it invalidates existing sessions. |
| `PUBLIC_STOREFRONT_ORIGIN` | Optional Customer Account group; same scope as `SHOP_ID` | Exact HTTPS origin registered for that environment's account redirects. Server configuration used in redirect URLs. May differ from `PUBLIC_SITE_URL`; see [Customer Account setup](#customer-account-setup). |
| `JUDGEME_PUBLIC_API_TOKEN` | Optional live reviews and aggregate fallback; all where enabled | **Public API Token** in the Judge.me app's API settings for the connected Shopify shop. Despite the provider's name, SoundX uses it only on the server and does not send it to shoppers. |
| `JUDGEME_REVIEW_PREVIEW` | Optional Local development only | Set explicitly for deterministic sample rating badges when no real rating is available. The flag is active only for `next dev` when its value is `true`; it does not enable Studio's Customer Reviews fixture or provider writes. Leave blank on Vercel. |
| `JUDGEME_WEB_REVIEWS_ENABLED` | Optional write gate; leave blank for this release, including Preview and Production | Set only after approved write QA. The server requires `true` and a configured Judge.me token; it also blocks live writes in Vercel Preview. Studio's simulated writes do not need it. |
| `RESEND_API_KEY` | Optional Contact delivery group; Production only when approved, Local or Preview only with approved test credentials and inbox | Sending key from Resend for the intended sender/domain. Server-only. |
| `CONTACT_FROM_EMAIL` | Optional Contact delivery group; same scope as `RESEND_API_KEY` | Plain sender email address on an approved, verified Resend sending domain. Server-only; preview simulation does not need it. |
| `CONTACT_TO_EMAIL` | Optional Contact delivery group; same scope as `RESEND_API_KEY` | Plain destination email address supplied by the support owner. Server-only; use a test inbox in non-production. |

The four Customer Account keys are all-or-none. For Contact delivery, all three Resend/contact keys must be present and both addresses valid. Do not copy Forward, Aspen or Pilot's unrelated variables into this project. The group readers live in [Shopify environment config](../src/lib/storefront/shopify/env.ts), [site origin](../src/lib/storefront/site.ts), [Weaverse SDK environment](../src/lib/weaverse/env.ts), [Reviews configuration](../src/lib/weaverse/product-reviews-data.ts) and [Contact delivery](../src/lib/contact/delivery.ts). `WEAVERSE_HOST` is an advanced SDK host override, not a standard install variable; leave it unset for the normal hosted project. The app clears `WEAVERSE_PUBLIC_API_BASE` rather than consuming an environment override. Vercel supplies its [system environment variables](https://vercel.com/docs/environment-variables/system-environment-variables); do not enter those in `.env.local` for normal development.

## Theme Settings and sections

Open the intended page in Studio and use **Theme Settings** for shared design and storefront controls. The [theme schema](../src/lib/weaverse/theme-schema.ts) defines the settings. Examples:

- **Layout, Colors, Typography, Buttons:** page width and shared UI tokens. Components may retain explicit layout or type settings; changing a font family does not change every text size.
- **Header, Footer, Announcement Bar:** global navigation, branding, locale controls and announcement content. Footer payment icons are a design list, not a live list of payment methods from Shopify.
- **Cart:** edit the empty-cart copy, discount/note controls and the USD free-shipping progress threshold. The code default is USD 200; the Studio value is a drawer estimate, not a Shopify shipping rule. Check the saved setting and announcement copy against Shopify before publication.

### Compose a page and assign a template

1. Choose the page or resource group in Studio's top page selector. Examples in SoundX: **Home** (`/`, `INDEX`) uses **Slideshow** with **Slide** blocks; **Product** (`/products/[handle]`, `PRODUCT`) supports **Main Product** and one body **Customer Reviews** section; **Collection** (`/collections/[handle]`, `COLLECTION`) supports **Collection Navigation**. `/products` and `/collections` are separate list templates. `/blogs/[blogHandle]` and `/blogs/[blogHandle]/[articleHandle]` load Blog and Article compositions with Shopify data.
2. Use **Add Section** in the Outline. Reorder with drag-and-drop, edit child blocks within their parent, or use the visibility control to hide a section without deleting its settings. Save the draft and reopen it to confirm the layout. Check at desktop, tablet and mobile sizes.
3. For a different layout on selected products or collections, choose that resource group and **Create template**. Name it and choose a base template if needed. Under **Assignments** when creating it, or via **Assign / Template assignments** afterward, select the Shopify resources. Save and publish the intended template, then visit an assigned resource and an unassigned resource in a separate shopper tab. The latter should keep the published default layout. These are Weaverse assignments, not Shopify Online Store Liquid template selections. See [Weaverse custom templates](https://weaverse.io/docs/features/custom-templates).
4. For the existing Custom Pages `/about` and `/contact`, edit the composition for the exact pathname. For example, `/about` can use **Highlight → Principle cards**; `/contact` uses **Contact Page Form**. These are distinct from Shopify resource templates; only adding a new Studio Custom Page does not make Next.js serve an arbitrary pathname.

Studio Design Mode and revision previews show draft content. A regular shopper URL on a Vercel branch Preview can still show the project's **published** composition; hosting a branch does not publish drafts. Verify the Outline, selection and a resource change in Studio, then compare against a plain shopper URL on the same deployment. Studio responses should be private/no-store and noindex; don't submit actual customer data to preview forms.

For code customization, reuse the existing section and inputs where possible. Define new schema settings and defaults under [`src/sections/`](../src/sections/), add them to the [shared schema list](../src/lib/weaverse/section-schemas.ts), wire the [client renderer](../src/lib/weaverse/components.ts) and [server registry](../src/lib/weaverse/server-components.ts), and preserve Studio element identity. Keep Shopify/provider reads in the route or server data layer, and align page eligibility with the schema. SoundX uses the Weaverse Next.js entry points, not the React Router patterns from Aspen or Pilot.

## Integrations

[Issue #7](https://github.com/Weaverse/soundx/issues/7) and the [PR #52 provider review](https://github.com/Weaverse/soundx/pull/52#discussion_r4986048350) define the release scope. The reviewer approved Resend only for Contact and accepted the outstanding deployment, checkout and delivery checks as follow-up for that merge, not as verified results.

| Feature | Current status | Without configuration or when unavailable |
| --- | --- | --- |
| Contact — Resend | Implemented for **Contact Page Form** on `/contact`; target deployment delivery still needs verification. | Missing or invalid config shows unavailable. Provider failures show a submission error and retain the entered values. Studio preview validates and simulates without sending. |
| Product reviews — Judge.me | Published review reads and ratings are implemented; live submissions remain gated. | No token hides the Customer Reviews section on shopper pages. Shopify rating/count metafields can still power badges. Provider failure is distinct from an actual zero-review result; users can retry a failed page read. Studio uses fixtures. |
| Newsletter | Deferred; no live signup provider or submission path. Klaviyo was removed. | Home and Footer preserve authored settings and show **Newsletter signups are currently unavailable.** There is no email field or Subscribe button. |

### Resend Contact delivery

1. In Resend, [verify the approved sending domain](https://resend.com/docs/dashboard/domains/introduction), following the records shown in that account. Ask the DNS owner to apply them if needed. Create a sending key and set the three [Contact environment variables](#environment-variables) only in the intended environment.
2. Use **Contact Page Form**, not the legacy **Contact Form** section, which does not deliver. The [server action](../src/app/contact/actions.ts) validates input and origin. [The adapter](../src/lib/contact/delivery.ts) sends from the configured sender to the support inbox, using the shopper's validated address for **Reply-To**. A Resend response with a message ID is acceptance, not inbox delivery.
3. Fixtures proved validation, missing config, preview isolation, request shape and failure handling. The implementation owner [reported a received local email](https://github.com/Weaverse/soundx/issues/7#issuecomment-7801645138) using the Resend test sender. Release QA still needs the verified sending domain, server-only configuration on the matching deployment, and one approved synthetic submission to confirm inbox arrival and Reply-To.

### Judge.me product reviews

1. Install Judge.me for the connected Shopify store and copy the **Public API Token** from its [API settings](https://judge.me/help/en/articles/8409180-using-judge-me-api). Add the token server-side, place **Customer Reviews** on the Product template, and verify a product with published reviews and one with none. The widget reader requests published data by Shopify **product** ID, not variant ID. Only public review fields reach the browser; reviewer email is not shown.
2. **Show Write a Review** controls section presentation, not permission to send. Leave `JUDGEME_WEB_REVIEWS_ENABLED` unset for release. Studio simulates submissions, and a live read after an accepted or uncertain submission only displays reviews Judge.me has published. An HTTP success or a changed review count is not proof that a new review was accepted or published.
3. Local Shopify-backed reads were verified with **Arc One** (one five-star review) and **Pulse Mini** (zero). Submission, moderation and follow-up reads were tested with fixtures. Pending: verify widget reads on the reviewed deployment. Before enabling writes, obtain approval, verify acknowledgement and moderation with an authorized dev-store test, and add a deployment-wide rate limit; the current server guard is per process.

See the [blocker register](../.weaverse/specs/2026-12-18--production-readiness-handoff/plan.md) for verification history and next steps. Older provider notes may describe superseded Klaviyo or generic Contact endpoint experiments; they are not installation instructions.

## Deployment

### Vercel Preview and Production

1. Import the repository in Vercel with the **Next.js** framework preset and the repository root as the project root. Set Node.js to **24.x**. Use `bun install --frozen-lockfile` for installation and `bun run build` for the build; leave the Next.js output settings on the framework defaults. Bun **1.3.14** is the repository/CI pin, not the Vercel Functions runtime. Vercel detects Bun from `bun.lock`; check the build log for the actual version. If the install must use the exact pin, Vercel documents an install override such as `bunx bun@1.3.14 install --frozen-lockfile`. See [Vercel package manager setup](https://vercel.com/docs/package-managers#pinning-a-bun-version).
2. Set the [environment variables](#environment-variables) before building. Scope **Preview** to the review branch if needed; use an approved test store/project or a disposable draft and test inbox when sharing resources. Scope **Production** to the approved production store/project and canonical domain. Keep credentials separate where practical and leave live review writes disabled. Enable access to Vercel's system variables: SoundX reads `VERCEL_ENV` for Preview indexing/write guards and `VERCEL_PROJECT_PRODUCTION_URL` as the canonical fallback. Redeploy after changes.
3. Generate a Preview for the exact approved commit. Compare Vercel **Deployment Details → Source** with `git rev-parse HEAD` from the approved checkout. Use that deployment's HTTPS URL in Weaverse **Preview URLs**, not an unverified Production alias or a moving branch alias. Confirm the Studio iframe can reach the preview under the project's deployment protection policy. Compare the same URL outside Studio. A working HTTP response, a GitHub status, or a saved Studio draft alone does not prove the right deployment or publication.
4. Deploy or promote to Production only after approval. Confirm the Production domain points to the intended deployment SHA. Publish the approved Studio revision separately and verify it in a clean shopper session. Record the SHA, URL, project/revision, browser, viewport and any blocked checks.

Local production smoke commands are `bun run build` and `bun run start`. The local `/api/shopify-check` is **development-only**. For code changes run `bun run format:check`, `bun run lint`, `bun run typecheck` (includes GraphQL validation), `bun run test`, `bun run build`, and `git diff --check` before requesting release review.

### Customer Account setup

If accounts are not needed, leave all four account variables blank. Otherwise:

1. In Shopify Admin enable **Customer accounts**, then open the chosen storefront's **Customer Account API** settings in Headless/Hydrogen. Use a public client compatible with Hydrogen and configure its permissions for the test workflows. See Shopify's [Customer Account API setup](https://shopify.dev/docs/storefronts/headless/building-with-the-customer-account-api/getting-started).
2. For each account-enabled environment, use a stable, registered HTTPS origin for `PUBLIC_STOREFRONT_ORIGIN`. A local HTTP quick-start URL is not an OAuth callback origin; use an approved HTTPS local hostname or tunnel if testing sign-in locally. Use the application's actual origin also for JavaScript origins when Shopify requests it.
3. Register the callback at that origin plus `/account/authorize`. Register the same origin **at the root** as the post-logout URL. SoundX posts sign-out to `/account/logout` and uses the configured origin as its logout destination; it does **not** implement Forward/Pilot's `/account/signed-out`. See the [account route wiring](../src/lib/storefront/shopify/customer-account-routes.ts).
4. With a dedicated test account, sign in at `/account`, check profile, addresses, order history and detail, sign out, then use Back and reload. Confirm account data is not shown after sign-out and account responses are not shared-cached. The earlier real-account test passed on local HTTPS; repeat it on the registered deployment.

### Post-deploy acceptance

- Run the [manual Studio QA checklist](../.weaverse/specs/2026-12-18--production-readiness-handoff/studio-qa-checklist.md), using **Contact Page Form** for ST-05. For ST-01, check draft isolation and `Cache-Control: private, no-store` plus `X-Robots-Tag: noindex, nofollow` on the Studio preview response. Check the desktop Footer locale picker as well as the Header selector and mobile Footer selector.
- Check published Home, Collection, Product, Blog/Article, About, Contact and policies, including links in Shop by Brand and Footer, resource publication, and variants. Exercise markets, cart updates and Checkout. Validate an approved active discount and compare Shopify's hosted order summary to the cart; stop before placing an order. The [Task 4 report](../.weaverse/specs/2026-12-18--production-readiness-handoff/plan.md#issue-8--task-4-production-verification) records the desktop and mobile passes for the tested US carts.
- Verify Preview noindex and `robots.txt` blocking crawlers, then check published canonical URLs, `robots.txt` and sitemap against the intended Production domain. Verify Contact sender DNS and receipt, Judge.me public reads, and the deferred Newsletter state in both placements. Do not treat local evidence as deployment acceptance.

## Documentation references

The guide follows [Forward's Next.js setup and Vercel README](https://github.com/Weaverse/forward/blob/65900ed31064/README.md), [Aspen's README](https://github.com/Weaverse/aspen/blob/049a71786324/README.md) and its [setup](https://github.com/Weaverse/aspen/blob/049a71786324/docs/setup.md), [sections](https://github.com/Weaverse/aspen/blob/049a71786324/docs/sections.md) and [integrations](https://github.com/Weaverse/aspen/blob/049a71786324/docs/integrations.md) guides, and [Pilot's environment and section guidance](https://github.com/Weaverse/pilot/blob/21e920c0c2ce/README.md). Commands, paths and provider settings here follow SoundX, not the reference themes.
