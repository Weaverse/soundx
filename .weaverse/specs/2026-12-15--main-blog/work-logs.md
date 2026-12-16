# Work log

## 2026-12-15 — Implementation handoff

- Confirmed `feat/storefront-journeys`. Reviewed the supplied Claude report, direct frame and variant measurements, repository instructions, installed SDK contracts and Next.js guidance.
- The parent reported 20 visible News articles in Shopify read `a496881f-ba91-45ba-ac25-5b19ff08301f-1797303102` and an existing published `BLOG/news` composition containing `blogs`. These observations came from the handoff.
- Added the route, metadata, scoped continuation endpoint, authored Main Blog registration and responsive presentation. Extracted shared article and breadcrumb pieces. Added fixture coverage for SDK identity, preview, deletion, cursor boundaries, URL handling, payload scope and errors.
- Reviewed the worktree changes manually. No automated checks, browser acceptance or live Studio verification were run in this implementation stage. Parent QA results remain pending. No staging, commit, content write or publication was performed.

## 2026-12-15 — Acceptance

- Opened the three Figma frames, representative child nodes, and the desktop
  card and Load More hover variants. The mobile list hover target was
  inaccessible and was not implemented.
- Captured `/blogs/news` against the published Weaverse composition and real
  Shopify data at 1728, 834 and 430 px. The layout matched the approved 1320 px
  desktop content width, 24/20 px tablet/mobile gutters, 196/320/140 px square
  secondary thumbnails, and 123 × 49 px Load More with 16 px corners. The
  published blog title is `News`; article text and imagery are live data.
  Tablet and mobile are taller than Figma because the approved six list cards
  render rather than the three in those mockups.
- SDK Section Preview measured 40 px top and 80/48 px bottom with Design
  default padding. In live Studio, the published section had Large padding;
  the storefront honors it. Selected Main Blog in the live outline and
  inspected all four settings groups and the ten-card iframe without saving.
- Confirmed desktop hover and keyboard focus at 300 ms, Load More at 400 ms,
  reduced motion, a mobile tap to the Shopify destination, and the existing
  horizontal Articles carousel on Home.
- Real Shopify pagination displayed 10 → 16 → 20 and removed Load More.
  An isolated production fixture verified duplicate-click suppression, 502
  retry with cards retained, cross-page deduplication, a partial last page,
  the sixth-edge cursor with Featured off, missing and invalid links,
  missing images, and empty/small blogs. A missing handle rendered Next's
  not-found UI with `noindex`; the streamed shell still returned HTTP 200.
- `format:check`, `lint`, `typecheck` (including GraphQL), all 245 tests,
  `build`, and `git diff --check` passed. No commit, publish, or store data write.

## 2026-12-15 — Issue #6 loading follow-up

- Added the responsive Blog skeleton at the existing page boundary. Reviewed
  the installed Next.js streaming, caching and navigation guidance and traced
  the render path with `cacheComponents` and `partialPrefetching` enabled.
  The synchronous page returns its fallback before the child calls
  `connection()`; the destination page owns the same boundary on client
  transitions. Load More uses the unchanged client state and API.
- Code-path verification only. Pending parent QA: production streaming on a
  direct request and a throttled client transition at desktop, tablet and
  mobile widths; status announcement and Load More success/failure.

- A local production build requested `/blogs/news` with a 2.8-second Shopify
  query delay. The loading status streamed at about 0.6 seconds and the
  News heading arrived at about 3.1 seconds. The previous production
  snapshot returned the same content without a loading status.
