# Implementation and acceptance plan

## Implemented

1. Resolve the nested Shopify article and the Weaverse ARTICLE composition with request-scoped React caching keyed by both handles and search parameters. Use the single article handle for SDK lookup and both encoded segments for the request pathname. Preserve the SDK locale and query. Explicit null resources call `notFound()`. Failed requests show translated retry UI. Prefer Weaverse SEO fields, then Shopify SEO, title and excerpt. Use the internal canonical for Open Graph and sharing.
2. Sanitize HTML on the server, demote body H1 elements, validate destinations and retain semantic content. Build initial and paginated Main Blog links from returned handles. Reuse the shared UTC date formatter.
3. Register `blog-post` once in the ARTICLE body with no children or section loader. Preserve Studio identity, empty children and deletion. Allow the existing empty Design Mode canvas. Layout defaults to Design default. Eyebrow defaults to ARTICLE and blank hides it. Hero and summary bylines and sharing default on. Overlay defaults to 10% with a 0–60% range. Back to Blog goes directly to the parent blog.
4. Follow Forward's route data context pattern in `src/app/[locale]/journal/[articleHandle]/page.tsx` at `65900ed310642634d5d66359783f703ba6b31dfd` and Pilot's single SDK handle in `app/routes/blogs/article.tsx` at `21e920c0c2ce87c516a089f2aad0d543a02f8066`, per the approved review.

## Issue #6 loading follow-up

- Use the Article page's existing Suspense boundary for first-load feedback.
  The skeleton uses Main Article's default gutters and 1320 px inner width,
  reserves the 524/640 px cover, and models the summary and opening body. It
  exposes one translated status; all shapes are inert and motionless. The
  estimate uses the default covered article, not the compact no-cover variant.
- Keep the fallback in the destination page rather than layering it over the
  Blog page. The boundary encloses the request-time reads; the shared theme
  layout, metadata and retry behavior are unchanged.
- Loading files: `src/app/blogs/[blogHandle]/[articleHandle]/{page,article-loading}.tsx`,
  `src/app/blogs/[blogHandle]/loading-status.tsx`, and `src/lib/i18n/static-content.ts`.

## Design targets

| Element | Desktop 1728 | Tablet 834 | Mobile 430 |
| --- | --- | --- | --- |
| Frame | 1195:17343 | 1243:13524 | 1243:13867 |
| Hero | 1195:17848 · 1320 × 640 | 1243:13532 · 786 × 524 | 1243:13875 · 390 × 524 |
| Summary | 1195:17856 · 1024 × 69 | 1243:13539 · 786 × 69 | 1243:13882 · 390 × 105 |
| Body image | 1195:17864 · max 890 | 1243:13553 · full column | 1243:13896 · full column |
| Back | 1197:9833 | 1243:13563 | 1243:13906 |

Use natural body image ratios, 36 px around figures and 48 px between groups. Allow long headlines and metadata to grow. Missing covers use a compact dark hero. Keep 64 px above the summary and 40 px before the body. Use shared heading, body, surface, card radius and control motion tokens.

## Verification

See [the work log](work-logs.md) for the Figma comparison, live Shopify and Studio checks, isolated browser cases, and repo checks. Studio has no visibility control for the legacy Related Articles item; do not remove the item as a workaround.

## Deferred work

Rendering Related Articles, Home link migration, sitemap and other issue pages are outside this approval. No publication is included.

## Files touched

- `src/app/blogs/[blogHandle]/[articleHandle]/{page,article-error}.tsx`
- `src/lib/storefront/{blog,shopify/blog,shopify/article-detail}.ts`
- `src/lib/weaverse/{components.ts,section-schemas.ts,main.tsx,page.tsx,server.ts}`
- `src/sections/main-article/{schema.ts,index.tsx,share.tsx,main-article.css}`
- `src/components/{icon,ui/article-card}.tsx` and `src/lib/i18n/static-content.ts`
- `tests/main-article.test.ts` and `tests/fixtures/{main-article,main-blog,weaverse-server}.mjs`
- This spec, plan and work log
