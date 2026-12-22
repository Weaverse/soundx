# Work log

## 2026-12-21

- Ran `git pull --ff-only origin main` in `codex/phase-1-release` and confirmed the branch was current at `1f88850`.
- Implemented linked Shopify resource images, removed the manual Brand image controls, and extended the navigation fixture.
- Compared the Brand panel JSX with `main`. The render tree, CSS classes, image sizing attributes and crop are identical apart from the image URL and alt text bindings.
- Ran `bun run format:check`, `bun run lint`, `bun run typecheck` including GraphQL validation, `bun run test` (270 passed), `bun run build`, and `git diff --check` with Bun 1.3.14 and Node 24.14.1. All passed.
- On the local production build connected to the demo store, `GET /api/navigation?handle=main-menu` returned four Brand images. All four Shopify image URLs and storefront collection routes returned HTTP 200.
- Chrome loaded all four original images and verified all four menu destinations at 1536×900, 834×1112 and 390×844. Each viewport exercise opened a collection and retained `country=VN&language=EN`. Measured image frames were 336×212.5 CSS px on desktop and 158×119 CSS px on tablet and mobile. The desktop dropdown was opened with Arrow Down.
- Verified the local Theme Settings schema still exposes the menu handle and Brand menu selector. The connected Studio UI and published deployment were outside this local check.
