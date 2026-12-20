# Customer Reviews implementation

## Design evidence

| State | Desktop (1728 px) | Tablet (834 px) | Mobile (430 px) |
| --- | --- | --- | --- |
| Reviews | `6442:19977`, 1320 px content, 280/732/228 summary, 40 px gap | `6442:33805`, 770 px content, 184/402/144 summary, 20 px gap | `6442:33989`, 390 px content, stacked summary, full-width CTA |
| Empty | `6441:22913`, 344 px divider, 48 px to copy | `6444:20260`, 344 px divider, 32 px to copy | `6444:20311`, 224 px divider, 24 px to copy |
| Write | `6441:23157`, 672 px panel, 32 px padding, paired name/email | `6444:20364`, 770 px panel, 32 px padding, paired name/email | `6444:20445`, 390 px panel, 20/24 px padding, stacked name/email |

The outer container uses the theme page width, with 40/32/20 px gutters. The panel's radius is 8 px; Compose stays in flow and replaces the list. Design changes approved for production: omit email from reviews, render fractional stars according to the numeric score, keep the disabled button's appearance on hover, and give the list/form transition and newly introduced controls the project's 220/150 ms motion defaults. Figma records a 400 ms ease-out hover dissolve on the authored CTA, page controls and form fields.

## Implementation

1. Register `customer-reviews` from one schema in the client and server registries. Limit it to one PRODUCT body instance. Use the theme heading level input and translation layer.
2. Pass Shopify's Product GID through the PDP query. Read the public product widget only for a visible section; use fixtures for Studio. Page changes use `reviews_page`, preserving the existing query. The list keeps the last successful page on failure and allows retry.
3. Resolve the product again in the Server Action. Check origin and path, validate and bound fields, and reserve a submission in a bounded, process-local window. Never retry an ambiguous delivery automatically. Do not publish or optimistically count a submission.
4. Close the form after an accepted or uncertain submission and automatically read its current public review page and summary through `GET /api/product-reviews/[handle]`. Keep the form and draft after validation errors or clear rejection. Keep the previous public data during loading and failures. There is no manual refresh after submission; publication data and review counts never change the submission receipt.

## Release boundary

Keep `JUDGEME_WEB_REVIEWS_ENABLED` unset until a permitted dev-store test verifies web reviews are enabled and confirms the provider acknowledgement. OpenAPI documents async submission and a nominal 200 without a response schema: a 2xx alone is not an acknowledgement. The process-local anti-duplicate limit is not a distributed rate limiter; enforce perimeter rate limits before enabling writes in a replicated production deployment. Never use the admin review listing as a storefront fallback.

## Files touched

- PDP route and Shopify detail query; Server Action under `src/app/products/[handle]/`.
- `src/sections/customer-reviews/`, translation content, product data context, and Weaverse registries/loader.
- `src/lib/storefront/reviews/` public widget, typed data and submission adapter.
- `.env.example` optional flag and focused regression fixtures/tests.
