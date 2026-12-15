# Implementation plan

## Design evidence

The approved review, marker supplement, screenshots and Figma metadata identify these About Us frames and their What guides us children. Dimensions below are design targets in pixels.

| About frame → section | Section | Content width | Header gap | Grid gap | Card | Card padding, block / inline |
| --- | --- | --- | --- | --- | --- | --- |
| 6390:18689 → 6390:18695 | 1728 × 410 | 1336 | 32 | 24 | 429.33 × 202 | 28 / 32 |
| 6393:19026 → 6393:19049 | 834 × 461 | 770 | 24 | 16 | 246 × 269 | 24 / 20 |
| 6393:24597 → 6393:24620 | 430 × 761 | 390 | 20 | 16 | 390 × 191 | 24 / 24 |

The three subtrees have no prototype reactions. Cards stay static. Use the local surface-subtle background, background card fill, border-subtle stroke, medium radius and text-main color. Include a one-pixel border on each side in intrinsic sizing. Desktop cards have a 200px minimum height. Allow wrapping and stretch cards within each row.

## Implemented steps

1. Extend the shared Highlight schema with a layout option, heading alignment and block-local marker controls. SDK 6.8 accepts one preset object per type. Preserve that object and all existing content settings.
2. Match SDK wrappers to current child snapshots by ID. Honor an empty children array, deduplicate links, exclude hidden and deleted entries and omit non-Benefit items from the grid. Subscribe to child changes and rebuild the mapping when the SDK supplies new wrappers after parent edits.
3. Count and render the same ordered cards. Show one column below 768px. At 768px and above use one column per card, except that four cards use two columns until 1024px. Omit an empty grid.
4. Keep copy resolution tied to the saved icon. Render a nonblank text marker verbatim or the selected icon. Suppress the section eyebrow only in the Principle rendering path without changing stored data.

## Authored About content

Set `layout` to `principle-cards`, `useContentBlocks` to true and `headingAlignment` to `left`. Use one `highlight--heading` with “What guides us” and `headingLevel` set to `design-default`. Each `highlight-benefit` uses `markerType` set to `text`, saved icon `package` and an explicitly empty `subheading`.

| Card label | Heading | Description |
| --- | --- | --- |
| 01 | Start with how you listen | A pair for the commute and a speaker for the living room do different jobs. Start with where and when you’ll listen. |
| 02 | Make the specs useful | We explain what details like fit, battery life, and connectivity mean for the way you’ll use your gear. |
| 03 | Help after checkout | If you have a question about your order or setting up your gear, you can reach us through our contact form. |

## Verification and deferred work

The production-build SDK fixture verified the layout and editing scenarios without a Studio write. See the [work log](work-logs.md) for measured sizes, the existing-layout comparison, the Studio limit rule, and the `/about` preview blocker. When that route has a connected preview, author the three cards in the About draft and verify the real Outline, drag, save, and reopen flows. No Home or live content should be changed to work around the About preview.

## Files touched

- `src/sections/highlight/schema.ts` — section and Benefit settings
- `src/sections/highlight/index.tsx` — ordered snapshots, header and grid
- `src/sections/highlight/highlight-benefit.tsx` — marker and copy rendering
- `src/sections/highlight/highlight.css` — responsive styling and hover scope
- `tests/highlight.test.ts` — schema and SDK rendering regressions
- This folder’s README, plan and append-only work log
