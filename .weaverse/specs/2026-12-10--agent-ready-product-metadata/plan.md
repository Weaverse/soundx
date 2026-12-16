# Implementation plan

1. Share the existing Shopify product read between the page content and `generateMetadata()` when both use the same handle and variant selection in one request.
2. Render Product JSON-LD in the server response. Use the selected variant for price, currency, and availability, including backorders.
3. Generate Open Graph and Twitter Card metadata from the product title, description, and first gallery image.
4. Configure the homepage `Link` response header to advertise `/.well-known/ucp`.

## Verification

- Inspect the complete HTML of a local production build with `AgentReadyBot` as the User-Agent. Verify the Product JSON-LD and eight metadata tags for an in-stock variant and a sold-out variant.
- Verify the homepage advertises the UCP profile and the advertised endpoint returns the profile.
- Run formatting, lint, TypeScript/GraphQL, tests, the production build, and `git diff --check`.
- After deployment, rescan the public demo and post the result on issue #36 once it reaches B or better.

## Deferred work

Reassess WebMCP and Markdown content negotiation if the production scan shows they are needed to reach the target. Changes to the development store's plan and password protection are outside the scope of issue #36.

## Files touched

- `src/app/products/[handle]/page.tsx` renders Product JSON-LD and share metadata.
- `next.config.ts` adds the homepage UCP discovery header.
- `README.md`, `plan.md`, and `work-logs.md` in this spec directory record scope, implementation, and verification.
