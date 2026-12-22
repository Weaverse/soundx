# Implementation plan

## Data and settings

1. Extend the second level of the existing menu query with linked collection, product, and article images. Aspen selects images through `MenuItem.resource` in `app/utils/root.server.ts` at `049a71786324c351b7692b39857e482fdb4d541d`. Pilot renders a leaf's resource image in `app/components/layout/menu/desktop-menu.tsx` at `21e920c0c2ce87c516a089f2aad0d543a02f8066`.
2. Pass the resolved images through the shared server read and the navigation endpoint used by Studio. Keep the Shopify order, titles, and URLs. Render title and link when the resource lacks an image.
3. Keep the Shopify header menu handle and the Brand dropdown selector in Theme Settings. Remove the four manual image bindings. Keep the original Brand panel image component, card dimensions, sizing attributes, and crop.

## Verification

- Exercise menu normalization with a linked image, a missing image, and an external link.
- Run repository checks and verify the actual Shopify menu and Brand links on desktop and mobile.
- Record the Studio verification boundary.

## Deferred work

Shopify menu content edits, Header Category, Footer, and the rest of the release issue remain separate from this change.

## Files touched

- `src/lib/storefront/shopify/navigation.ts`
- `src/components/header/{brand-menu,connected,types}`
- `src/lib/weaverse/settings/header.ts`
- `tests/fixtures/shopify-navigation.mjs`
