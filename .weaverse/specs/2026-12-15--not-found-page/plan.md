# Implementation plan

## Design decisions

Figma tablet `1380:13891` (834 × 2154) and mobile `1380:13903` (430 × 2092) show 76 px navigation followed by 840 px of content and the theme footer. Use the responsive header because the tablet frame clips a desktop instance. Keep the same layout at 640 px and desktop as an extrapolation.

1. Center content `1380:13894` and `1380:13906` with 40 px top, 80 px bottom and 32 px side padding. Cap the fluid inner column at 910 px with a 720 px minimum height. Allow narrow headings and link labels to wrap.
2. Use `#fafafa` from the frame and the theme’s Inter UI and main text tokens. Set decorative 404 in heading H2 size (53/63.6) with `#cfd5db`, the H1 in heading H3 size (44/55) and the message in UI base (14/21). Use 8 px text gaps and 40 px before the link. Correct the message’s trailing comma to a period.
3. Use the primary Button at its default size (design target 134 × 49, radius 16). Hover variant `1152:11765` uses a 400 ms ease-out dissolve. Preserve reduced motion. The click prototype has no destination, so follow the label to `/` immediately.

## Routing

1. Preserve existing handlers and replace any incoming fallback URL header. Forward the original URL on GET and HEAD outside API and framework paths. Resolve exact document requests for `/admin` after Hydrogen interception using the SDK’s local redirect.
2. Use Next’s `globalNotFound` file convention to check unmatched URLs, with `connection()` inside Suspense and the existing root layout for theme chrome. Check document and restored Flight headers before using the server Storefront client. Skip Studio queries so preview credentials cannot be included in redirect destinations. Fall back to the 404 when lookup fails.
3. Check Shopify redirects on confirmed resource misses before `notFound()`. Keep the shared route-level fallback side-effect free: Next can evaluate the fallback slot on requests that never become 404. Scope announcement visibility to the page marker. Keep Next’s automatic `noindex`.

## Verification

- Compare 430 and 834 px against the source frames. Inspect 360, 640 and desktop widths, keyboard focus, hover, reduced motion, home navigation and announcement restoration.
- Check unknown HTTP 404, title and noindex, streamed product and article misses, API and mutation exclusions, upstream errors and the admin Location header.
- Trace fixture redirects for an old URL and missing product. Check a valid path with a conflicting fixture redirect for both routing priority and speculative lookup activity. Inspect the resulting browser destination separately from HTTP status.
- Run formatting, lint, typecheck, tests, build and diff checks in the integration pass.

## Deferred work

Changing streamed status codes would require earlier resource checks or different streaming boundaries. Keep the existing behavior. Use fixture redirects for QA because the store reported no configured URL redirects. No Admin writes are planned.

## Files touched

- `next.config.ts`, `src/app/global-not-found.tsx`, `src/app/layout.tsx`, `src/app/not-found.tsx` and `src/app/not-found.css`
- Confirmed miss branches in About, Contact, product, collection, blog, article and policy routes
- `src/lib/i18n/static-content.ts`, `src/proxy.ts` and `src/lib/storefront/shopify/not-found.ts`
- `tests/not-found.test.ts`, `tests/fixtures/not-found.mjs` and the Cart Studio fixture’s Next navigation mock
- This folder’s `README.md`, `plan.md` and `work-logs.md`
