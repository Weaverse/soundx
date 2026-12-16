# Implementation and acceptance plan

## Implemented

1. Resolve the blog and authored Weaverse page together. Share the request between Next metadata and rendering. Prefer SDK SEO fields, then Shopify SEO and the blog title. Missing Shopify blogs call `notFound()`. Shopify errors propagate. Missing Weaverse pages yield no authored body. Design Mode may mount an empty canvas. Section Preview uses route data.
2. Register `main → blogs` using the existing client and server schema lists. Preserve Studio identity and empty child arrays. No merchant-authored children are required. Forward's data context pattern comes from `src/app/[locale]/archive/[blogHandle]/page.tsx` at `65900ed310642634d5d66359783f703ba6b31dfd`, as recorded in the supplied review.
3. Request ten newest article edges once. The list-only view resumes at edge six when later edges exist, even if Shopify reports no further page. The featured view resumes after the initial page. Fetch six per subsequent GET at `/api/blogs/[blogHandle]?after=…`. Keep cursors opaque, reject duplicate parameters and detect stalled pagination. Deduplicate article IDs. Keep prior cards and the cursor on failure. Move focus to the first appended card when the trigger still has focus.
4. Use the shared image, article metadata, breadcrumb, Button, Icon and section layout primitives. Render missing images as neutral tiles. Only validated absolute Shopify destinations produce links and CTAs. Home retains its own item context, preview and carousel.

## Issue #6 loading follow-up

- Use the Blog page's existing Suspense boundary for first-load feedback.
  The static skeleton uses Main Blog's default gutters, 1320 px inner width,
  lead and secondary grid, and list breakpoints. It exposes one translated
  status; all shapes are inert and motionless. The skeleton approximates the
  default featured layout without reading or changing merchant settings.
- Keep Load More in `BlogFeed`: it fetches the continuation API and updates
  local state, retaining the rendered cards and existing error message.
- Keep the boundary in the destination page, outside `connection()` and the
  route param, query, and composition reads. The shared theme layout remains
  unchanged; its own pending work can delay the first visible page shell.
- Loading files: `src/app/blogs/[blogHandle]/{page,blog-loading,loading-status}.tsx`
  and `src/lib/i18n/static-content.ts`.

## Design decisions

| Evidence | Approved implementation |
| --- | --- |
| Desktop `1195:16026`, tablet `1243:12165`, mobile `1243:12908` | 1728, 834 and 430 px reference viewports. Subtle surface, 40 px top, 80/48 px bottom, 40/24/20 px gutters. Header breadcrumb gap 24 px, title 44/37 px, posts start 40 px below. |
| Lead `4017:30556`, `4017:30746`, `4017:30939` | Two 648 px desktop columns with a 24 px gap. Fill the lead square without the stray 16 px gap. Contain wrapping copy within the image on smaller screens. |
| Secondary `4017:30567`, `4017:30756`, `4017:30949` | 196/320/140 px square thumbnails, 16/12/12 px radius. Secondary excerpts appear on desktop only. |
| List `1195:16982`, `4017:30786`, `4017:30977` | Use a shared 1320 px inner width. Desktop card/image widths change from 658/317 to 650/313 px. One consistent list style on tablet and mobile. Featured-to-list gap 80/32 px and row gap 36/32 px. |
| Hover `1495:15445`, CTA `1495:15459` | Desktop hover and keyboard focus fade a solid 30% black layer and a 14 px Read More pill over 300 ms ease-out. Reserve space at the bottom of the text column. Keep the image radius at 16 px and scale unchanged. Mobile variant `1154:11928` was unavailable and is omitted. |
| Load More `1195:17341`, `1243:12213`, `1243:12940` → `1152:11763` | Center 64 px below content. Secondary button, 123 × 49 px minimum, 20/16 px padding, white to dark with inverse text over 400 ms ease-out. Reduced motion disables transitions. |

## Files touched

- `src/app/blogs/[blogHandle]/page.tsx` and `src/app/api/blogs/[blogHandle]/route.ts`
- `src/lib/storefront/{article,blog,shopify/blog}.ts` and `src/lib/i18n/static-content.ts`
- `src/lib/weaverse/{components.ts,section-schemas.ts,main.tsx,page.tsx,server.ts}`
- `src/sections/main-blog/{index.tsx,card.tsx,schema.ts,main-blog.css}`
- `src/components/ui/{article-card,breadcrumb-list}.tsx`, `src/sections/articles/{article-item.tsx,loader.ts}` and `src/sections/main-product/blocks.tsx`
- `tests/main-blog.test.ts` and `tests/fixtures/{main-blog,weaverse-server}.mjs`
- This spec folder

## Verification

- The work log records production storefront, live Shopify, live Studio,
  SDK Section Preview, and isolated fixture results separately.
- The published News composition currently uses `Vertical padding: Large`.
  The schema defaults to `Design default` for new sections, and the SDK
  Section Preview verifies the reference padding without changing authored data.
- The mobile list hover destination `1154:11928` remains unverified and unused.

## Deferred

Article details need their own approved design. The all-blogs directory and sitemap are outside this task. No sample assets, live Studio changes, deployment or publication are included.
