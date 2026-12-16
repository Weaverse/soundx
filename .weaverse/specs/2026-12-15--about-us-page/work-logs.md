# Work log

## 2026-12-15 — Local implementation

- Confirmed `feat/storefront-journeys` and inspected existing changes. Reviewed the supplied Claude report, Figma child evidence, published assignment snapshot, installed App Router documentation, SDK contracts and SoundX route and section code.
- Added the explicit CUSTOM route, metadata, Studio canvas support and two registered sections. Extended the existing split and Map while keeping legacy presets. Shared the existing link validator between Story and Contact.
- Added regression coverage for request identity, SEO, empty and missing pages, authored headings, registry membership, Studio headers, inactive actions, separate paragraphs and address gating.
- Added no fallback composition. The named design-only canvas stays empty until the merchant authors it.

## 2026-12-15 — Figma, browser and Studio acceptance

- Claude checked frame and child measurements and prototype interactions. The production fixture measured Story at 732 + 604 × 544 px, 417 + 353 × 528.28 px, and a 390 × 528.28 px copy panel over a 390 × 332 px image. The Map viewport measured 896 × 416, 770 × 358, and 390 × 181 px. Map details differed by at most 1.08 px on tablet/mobile; primary buttons were 49 px high with a width difference of at most 1 px. All three widths had no horizontal overflow. CTA hover used 400 ms ease-out and had no transition with reduced motion.
- Verified the CUSTOM handle, `en-US` request context, repeated query parameters, a single H1, no breadcrumb and a query-free fallback canonical. A missing public page rendered Next's not-found UI and `noindex` on a streamed response. Design Mode supported an empty canvas without adding storefront content.
- In Studio, edited the five sections and uploaded the Figma Story photo via Media Manager to Shopify. Reordered the Story paragraphs and the Principle cards through the Outline. Verified four cards, deletion down to one and restoration to `01`, `02`, `03`. Labels stayed with their block IDs when dragged. Saved and reopened `cmxo8h0kp0000glu1j10cgn3p`. Fixed a Design Mode-only hydration mismatch where the SDK server rendered defaults before the client applied draft settings. Reopened again: the saved Editorial and Split layouts rendered without a Next development issue.
- Public composition responses matched before and after the draft save. The legacy example Map was hidden in the draft only. The new Map has no production address or hours. The Juneau address, hours and map tiles in screenshots are a Figma fixture, never saved to the new Map. `/contact` returns 404; the draft keeps the requested link.
- Legacy Image with Text Default and Map Overlay screenshots were pixel-identical at all three widths. Existing Highlight layouts were not changed.
- Passed `bun run format:check`, `bun run lint`, `bun run typecheck`, `bun run test` (254 passed), `bun run build` and `git diff --check`. No commit, push or publication.
