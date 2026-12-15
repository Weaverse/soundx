# Work log

## 2026-12-15 — Local implementation

Confirmed `feat/storefront-journeys`. Read the approved review and marker supplement, inspected all three screenshots and compared the nested Figma frames with the metadata. Reviewed the installed Next.js boundary guide, SDK item normalization and wrapper creation, the existing Highlight preset and the FAQ subscription pattern.

Added the opt-in layout, shared heading alignment, per-Benefit markers and responsive static grid. Added regression cases using the existing Highlight test harness for authored copy, ID order, visibility, deletion, insertion, legacy IDs, explicit clears, both heading paths and marker changes.

No tests, lint, formatting, build, browser or live Studio checks were run during this implementation stage. The parent owns these checks and the draft or disposable fixture. No external content was changed.

## 2026-12-15 — Acceptance

- Captured the production-build SDK fixture with the three Figma cards at 1728, 834 and 430 px. The section measured 410.09, 461.30 and 761.30 px high. The grids measured 1336, 770 and 390 px wide; card sizes were approximately 429.33 × 202, 246 × 269 and 390 × 191 px. Verified 24/16/16 px grid gaps, 16 px corners, 1 px `border-subtle`, and the left-aligned H2. The desktop hover probe returned no transform or transition. Both legacy layouts produced pixel-identical screenshots before and after at all three sizes.
- A local fixture editor exercised the running SDK stores without reloading the page: added a fourth Benefit, reordered while preserving IDs and labels, hid and restored one card, deleted cards through 4 → 3 → 2 → 1 → 0, verified stale `childIds` could not restore an explicit clear, and added a fresh Benefit with a new ID and the Icon default. Checked 4/2/1, 3/3/1, 2/2/1 and 1/1/1 columns at the reference sizes. Long text wrapped without horizontal overflow and the cards in its row matched heights.
- Verified alignment for a native H2 and a legacy inline H5, and Icon → Text → Icon with a custom image. The marker switch preserved the literal zero-prefixed label, card copy and an intentionally empty per-icon heading override.
- Studio lists `/about`, but its local preview returns HTTP 404 and there is no connected Weaverse Outline to edit. No About draft was saved. In the running Studio Add item picker, the limit predicate counts IDs of all linked children of the candidate type, not just those visible; it does not read `__hidden`. At four authored Benefits, hiding one therefore does not release a slot; removing its link does. The existing Home Highlight menu was inspected read-only. Actual drag and draft save/reopen on About remain unverified.
- `bun run format:check`, `bun run lint`, `bun run typecheck` (including GraphQL), `bun run test` (251 passing), `bun run build` and `git diff --check` passed. No commit, push or publish.
