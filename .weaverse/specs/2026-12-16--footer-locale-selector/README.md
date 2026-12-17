# Footer Locale Selector

- Status: implemented; verified locally; awaiting review
- Owner: SoundX storefront maintainers
- Created: 2026-12-16
- Last Updated: 2026-12-16

## Original Prompt

[Issue #7](https://github.com/Weaverse/SoundX/issues/7) — implement the Footer locale selector for tablet and mobile on `codex/issue-7-production-readiness` from the approved Figma handoff. Reuse the Header picker and the existing Footer theme setting. Verify the layout at 834 and 430 px, desktop regression, US/USD to VN/VND, keyboard, touch, long labels, and the Studio toggle. Run the repo checks and stop at a reviewable diff without committing or pushing.

## Summary

At tablet widths the selector sits beside the legal links and payments remain right-aligned. On mobile the selector has its own row between legal links and copyright. The existing Studio switch removes the row completely. Both placements share one accessible picker and Shopify-validated URL locale. The branch had the Header slot but no mounted picker, so the Footer implementation also mounts the shared control in that existing desktop slot. No new theme settings, cookie persistence, cart mutation, or checkout changes.
