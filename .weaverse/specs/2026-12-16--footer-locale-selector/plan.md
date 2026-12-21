# Implementation plan

## Figma and layout

- Tablet: frame `1236:12685`, selector `6427:22006`. Keep a 24 px gap after legal, 8 px above copyright, and the payment group vertically centered against the entire bar. Allow the left group to wrap before it overlaps payments.
- Mobile: frame `1236:13197`, selector `6427:22160`. Four left-aligned rows with 20 px gaps. Both frames use 40 px horizontal and 32 px vertical padding. Keep the existing 24 px horizontal inset below 430 px.
- Trigger: 32 × 26 px flag box, 24 × 18 px flag, 16 px chevron, 8 px gaps, Inter 12/600. Use `text-main` instead of the Figma subtle color for contrast. Truncate only the country name; keep its full accessible name and visible currency. Bundle US and Vietnam flag assets; other markets use their country code.

## Shared picker and data

- Read available countries, currencies and languages from Storefront API localization; use the Shopify default language for an unsupported request when available. Derive both triggers from the server-confirmed locale; do not optimistically display a pending selection.
- Search countries, select an available language, then Cancel or Apply. Use a native popover with keyboard focus, light dismiss and viewport-aware sizing. Place the Footer panel 8 px from the trigger where space allows, with a 360 px width cap and a 256 px country list cap. Use 150 ms for the chevron, 220 ms for the panel, and no motion when requested.
- POST validates the selection with Shopify. Keep the pathname, fragment and unrelated query parameters. Remove cursors when market context changes and price bounds when the currency changes. Stay on the current page and keep the draft if validation or confirmation fails.

## Verification

Compare live tablet and mobile bottom bars against Figma; check desktop, a narrow viewport with a long country name, both input modes, unsupported language, and Studio live toggle. Run repo checks.

## Scope boundary

Cart buyer identity, checkout currency, country persistence across links that omit locale query parameters, and market context in additional catalog routes are not part of this Footer change. The approved open-state panel is not a Figma prototype measurement.

## Files touched

- Shell and theme: `src/app/layout.tsx`, `src/app/globals.css`, `src/proxy.ts`, `src/components/footer/{bottom-bar,connected}.tsx`, `src/components/header/connected.tsx`, `src/lib/i18n/static-content.ts`.
- Picker and locale: `src/components/market/`, `public/icons/flags/`, `src/app/api/locale/route.ts`, `src/lib/storefront/market-selection.ts`, `src/lib/storefront/shopify/localization.ts`.
- Tests: `tests/market-selection.test.ts`, `tests/fixtures/theme-layout.mjs`.

## Issue #8 · Phase 1 Footer follow-up

- Use the children of the Shopify `Follow` group as ordered text links. Exclude missing URLs, storefront routes, and placeholder destinations. Omit the whole row when nothing can be linked.
- Keep the heading and arrow non-interactive on desktop/tablet; use the existing disclosure on mobile. Keep each valid child's original external URL without locale decoration.
- Match desktop node `6427:21929` by showing the existing, settings-controlled Footer picker beside the legal links. Keep Header and the tablet/mobile layouts unchanged.
- Verify three, two, and zero valid social links without publishing test destinations in Shopify. Verify the real menu and the internal market-aware links separately.
