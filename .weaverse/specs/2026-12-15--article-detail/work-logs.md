# Work log

## 2026-12-15 — Implementation handoff

- Confirmed `feat/storefront-journeys` and reviewed the supplied Claude report, three screenshots, child metadata, repository guidance, installed Next.js guides and SDK request handling.
- Implemented the server article read, sanitization, SEO, translated error recovery, Main Article section and Main Blog internal links. Added isolated regression cases for SDK rendering and revalidation context, two blogs sharing a handle, unsafe content, missing resources, API failure and pagination.
- No lint, test, build, browser or Studio verification was performed in this implementation pass. Parent owns the checks, visual comparisons and authorized draft visibility review. Record those outcomes in a later entry. No external service or environment changes were made.

## 2026-12-15 — Acceptance

- Compared the three Figma frames and child nodes against the production fixture using the design title, body and images. At 1728/834/430 px the hero measured 1320 × 640, 786 × 524 and 390 × 524 px. The summary measured 1024 × 69, 786 × 69 and 390 × 105 px (icons on a second, left-aligned row on mobile). Verified 64 px from the hero to the summary, 8 px from eyebrow to title, 40 px from summary to body and 16 px radius. The approved natural image ratio makes the three square fixture images taller than the Figma crops: 890, 786 and 390 px square. Dates use the shared format; title line breaks can differ with web font metrics. Header and Footer were not changed; the isolated fixture does not populate shop navigation.
- Live Shopify: rendered `Listening Safely: Better Habits for Long Sessions` and `Multi-Room Audio: Building a System That Feels Effortless` with their own data on the same Studio template. Main Blog displayed 10 internal links, then 16 after Load More; the first appended link resolved to its Shopify article. Live sample body HTML had no embedded headings or images; those were checked with the Figma-content fixture.
- Browser fixture: checked missing cover, missing author (date retained), a 255-character title with no horizontal overflow at 430 px, sanitized markup, and two blogs with the same slug and distinct titles, canonicals and back links. Missing blog/article rendered Next's 404 with `noindex` in an HTTP 200 streamed shell. Upstream failure rendered a separate error with Retry; Retry requested the route again. Verified initial and appended card navigation, Back to Blog, keyboard focus, reduced motion, real clipboard copy with Web Share unavailable, and all three social destination URLs. A simulated Web Share platform verified the canonical payload and silent cancellation; did not open the native OS share sheet.
- Studio: selected Main Article on Default article, inspected settings and toggled Show share off and back on in the preview without saving. Switching resources refreshed the article while preserving the same template section ID. The section uses route data; settings edits did not call a section loader. The isolated SDK revalidation test reconstructs the full article pathname, article handle, locale and query.
- Related Articles is absent from the Studio Outline and preview. The authored payload still contains `0196f698-2edb-723f-bd1f-08161599b833` with its existing settings; no visibility control was available. No draft was saved, no node was changed and nothing was published.
- `bun run format:check`, `bun run lint`, `bun run typecheck` (including GraphQL), `bun run test` (246 passing), `bun run build` and `git diff --check` passed. No commit or push.

## 2026-12-15 — Issue #6 loading follow-up

- Added the responsive Article skeleton and shared translated status. Traced
  the Cache Components path against the installed Next.js guidance: the
  Article page returns its own boundary before the child calls `connection()`;
  neither direct rendering nor client transitions require rendering BlogPage.
  Metadata and request-scoped data resolution are unchanged.
- Code-path verification only. Pending parent QA: production streaming on a
  direct request and a throttled client transition, mobile/tablet/desktop
  geometry, status announcement, and the transition to the article or error.

- A local production request for the live Listening Safely article delayed
  its Shopify query by 2.8 seconds. The loading status streamed at about
  0.6 seconds and the article heading arrived at about 3.1 seconds. The
  previous production snapshot returned the article without a loading status.
