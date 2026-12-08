# Implementation plan

1. Use the `serveAgentsMd` helper in the installed Weaverse SDK and reuse the Shopify client and canonical origin helper.
2. Serve the handler on `/agents.md` and `/llms.txt`. Add Shipping Policy to the existing policy route and sitemap data.
3. Verify Markdown responses and follow the canonical UCP, sitemap, and policy links on a local production build.
4. After the combined Agent Ready release, verify both public endpoints and run the Agent Ready scan.

## Files touched

- `src/lib/storefront/agents-md.ts` shares the SDK integration across the two endpoints.
- `src/app/agents.md/route.ts` and `src/app/llms.txt/route.ts` register the routes.
- `src/lib/storefront/shopify/policies.ts` includes Shipping Policy in existing consumers.
