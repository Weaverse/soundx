# Work logs

## 2026-11-19 — Scenario 4 implementation

Read Figma desktop/mobile contexts with screenshots. Added the layout setting, four staggered scrolling rows, live Studio child snapshot subscription, repeated presentation-only links, desktop hover preview and text feedback. Kept existing three scenarios and Shopify loaders unchanged. The shared preview preserves its last image during fade-out. Hover images are suppressed below 1024px and on coarse/touch pointers. Reduced-motion disables animation/transitions.

Formatting, lint and typecheck/GraphQL validation passed. All three Collection List tests passed, including a real Weaverse renderer test covering loader data, four rows, collection counts, hidden heading and unique Studio identities. Browser connection inventory reports browser automation unavailable; no visual/Studio behavior verification is claimed. Full test suite and build results follow below.

Final checks: all 62 tests passed, production build passed, and git diff --check passed. Reviewed the final in-scope diff. No commit, push, or external Studio/store changes performed. Ready for the user's desktop/mobile Studio test; visual matching and hover feel remain to be confirmed there.

## 2026-12-24 — Headless collection title links

The Shopify Storefront API resolved Noise Control & Focus (`noise-control-focus`) with `onlineStoreUrl: null`. Scenario 4 now builds the local collection URL from the resolved handle and adds the applied market parameters. The other Collection List layouts still read their previous URL field. Existing marquee animation, hover preview, and keyboard focus handling are unchanged.

The local production build opened `/collections/noise-control-focus?country=VN&language=EN` after desktop hover and click (US → VN), and `/collections/noise-control-focus?country=US&language=EN` after one mobile tap (VN → US). Tab then Enter from a `VN/VI` request opened the VN/EN collection because Shopify supplies only EN in that market. All three destinations rendered the expected collection heading. The renderer regression checks both a missing Online Store URL and an old external URL, and keeps visual copies out of sequential keyboard navigation.
