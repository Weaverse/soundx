# Work logs

## 2026-12-15 — Implementation handoff

- Confirmed the existing `feat/storefront-journeys` worktree. Read repository guidance, installed Next forms and Server Actions guides, the approved review and supplied Figma evidence.
- Added the explicit Contact route, canvas forwarding, route-scoped benefit styles and form registration. Reused the existing SDK fallback and authored-tree handling.
- Added form presentation, localized status and field feedback, server validation and a server-only HTTPS transport. Documented blank environment keys. Preserved the legacy form.
- Added a shared desktop split width cap and an opt-in Contact responsive profile. Left navigation and slide selection logic unchanged.
- Wrote isolated route and action regression coverage and a split profile regression test. No scripts, tests, formatting, build or browser checks were run for this handoff. Integrated QA and Studio acceptance remain with the parent.
- No external service edits, actual messages, commits, pushes or publication.

## 2026-12-15 — Browser and Studio acceptance

- Verified the existing CUSTOM Contact assignment (`cmayyw62x1wx2r7ki8605mf4b`, locale `en-us`). Authored the four sections in its existing root. Hid the legacy Map and Promotion only in the draft, removed the newly inserted inactive Technology preset blocks, selected Contact page for split Testimonials, and replaced the outdated $49 benefit subtitle with neutral checkout wording. Verified a placeholder edit reached the canvas and restored the Figma value.
- Saved and reopened draft `cmxof5wig0003gjmxjirmxuyj`, matching all four section IDs and the layout setting. The draft shows the existing verified speaker photo and the SDK Home preset's Headphones slide in preview, not a merchant-sourced review. Published public page items and metadata were identical before and after.
- Chromium fixture at 1728 / 834 / 430 px: Contact Page Form measured 603 / 1003 / 1045 px tall; its image measured 668 × 603 / 770 × 448 / 390 × 278 px. Benefit columns were 4 / 2 / 1; section height was within 2 px of Figma. Split testimonials measured 679 / 529 / 732 px tall. Image-to-quote gaps were 40 px desktop, 36 px tablet and 64 px mobile. Image-to-stars measured 40 px desktop, 36 px tablet and 28 px mobile. No horizontal overflow.
- Verified the shared desktop split cap with Page widths 1400 and 2000 (40 px gap for both) and 1120 (image and stage shrink while the gap stays 40 px). The legacy form retained its single-column split styling and field requirements. Default Testimonials retained tablet/mobile stacking; Centered carousel kept keyboard navigation and finite arrows. A touch swipe advanced the Contact profile and disabled the final arrow.
- Exercised the Next Server Action in the built storefront with a controlled mock endpoint: keyboard field order, required and invalid-email errors, pending state, one submission from two rapid Enter presses, all values retained after 502, and reset after 202. Verified 400 ms ease-out for Send message and no transition under reduced motion. The isolated automated fixture also covered unavailable configuration and transport failure.
- Opened the actual saved Studio draft preview and submitted synthetic input. It displayed “Preview successful. No message was sent.” SDK Section Preview also simulated success while the mock transport was configured. No message was sent to Shopify, a mail provider, or a real inbox.
- Passed `bun run format:check`, `bun run lint`, `bun run typecheck`, `bun run test` (256 passed), `bun run build` and `git diff --check`. No commit, push or publication.

## 2026-12-15 — Issue #6 scope and follow-up

- Confirmed that `/about` and `/contact` are the two Weaverse CUSTOM content routes in scope. The subsequent integration task owns the receiving provider and real receipt verification.
- Re-ran the Contact fixture. Local Chromium confirmed required-field errors and preserved the entered fields when the unconfigured transport returned unavailable. Neither delivery environment key was set locally.
- Used a CSS custom property for the merchant's testimonial image-label color. The compact Contact badge continues to use the theme's primary text color through the normal CSS cascade.
