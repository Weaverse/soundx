# Work log

## 2026-12-07

- Implemented the PRODUCT section, bounded Storefront query, shared specification gating, and common chevron rotations. Preserved the existing specification intro and Similar Products implementation.
- Added an isolated Quietform fixture composed from both SDK presets, plus focused saved-tree, rendering, parser, and shared-read assertions. Studio and production browser verification remain pending.
- The focused SDK renderer assertion passed. The reader fixture identified a duplicate GraphQL fragment. Removed the duplicate and reran the reader fixture directly. Its document validation, parser, and shared-read assertions passed against the installed Storefront schema. The fixture assumes that bundled introspection schema is valid because the SDK schema itself reports an unrelated interface deprecation mismatch.
- Left hidden children mounted through their SDK wrappers so Studio can restore visibility through the SDK subscription. Browser verification of that behavior remains pending. `git diff --check` passed.
- Full format, lint, TypeScript/GraphQL, 227 tests, production build, and `git diff --check` passed.
- Chromium rendered all six Quietform fixture blocks at 1728/834/430 px using the actual SDK renderer and production CSS. Inner widths were 1256/722/390 px, gaps were 40 px, and editorial photos measured 596/329/390 px by 520 px. On mobile Row 1 rendered image then copy, and Row 2 copy then image. The fixture uses product copy and existing repository photos rather than the design samples.
- The same renderer preserved saved reorder, hidden and deleted states. When Specifications was hidden, the Strip still had 44 hours, 42 mm dynamic, and 248 g. The server fixture observed one specifications read when both blocks were visible and one read without the intro when only the Strip was visible.
- Shopify returned no `soundx.product_demo` for Quietform and Pulse Mini. The production SDK Preview on Pulse Mini showed the product-title and `info.summary` fallback with 18 hours, 45 mm full-range, and 0.62 kg. The authored storefront fixture without Demo only rendered Hero and Strip. Studio Design Mode retained selectable identities for empty blocks; the live Studio PRODUCT Add section menu listed Product Description & Demo. No live Studio block was added, selected, moved, or saved.
- In production Chromium at all three widths, Space and Enter toggled both Main Product disclosures. Each chevron measured 0 degrees when closed and 180 degrees when open; motion was 220 ms normally and off in reduced motion. One 1 px divider remained between the two disclosures.

### Issue #5 Product Story source update

- Switched the server reader to the authored `content.product_story` metafield. Mapped the Story, ordered editorial rows, nested media, features, and moments into the existing Product Demo data boundary. Editorial rows use saved reference IDs to retain positions when Shopify omits a node.
- Added server-side rich-text normalization, static glyphs for the catalog icon keys, and per-product card headings with saved Weaverse overrides taking precedence. The Specs Strip still shares the independent specifications read. The PDP route, registries, and preset tree were outside the edit.
- Inspected the supplied snapshots with jq. Each product has two editorial rows, six features, and three moments. The authored editorial image pairs are Arc One and Studio One Pro for Quietform, Pulse One and Move Pro for Pulse Mini, and Charge Base and Headphone Stand for Ear Cushions.
- `bun test tests/product-demo.test.ts` passed both tests, including validation against the bundled Storefront schema. Focused Biome checks passed on the eight changed source and test files. `git diff --check` passed for tracked changes. OMP owns full verification and the browser and Studio pass for this update.
- Production SDK Preview in Chromium matched live Shopify Story titles, introduction, ordered editorial paragraphs and highlights, all six features with icons, and all three moments, including exact media filenames and media asset alt text, for Quietform, Pulse Mini, and Ear Cushions at 1728/834/430 px. All three Story payloads were complete. All three products lacked `microphone_count`; Ear Cushions only had `weight` among the configured Strip metrics. Preview kept empty metric identities for editing.
- The saved PRODUCT composition did not include the section on those product routes. No Shopify or Studio data was modified. Saved heading overrides, row bindings, and absent-content behavior passed the SDK renderer and reader fixtures.
- Full format, lint, TypeScript/GraphQL, 227 tests, and production build passed after narrowing the dynamic HTML tag types in the rich-text renderer.

### Issue #5 Product Demo polish

- Applied the full-width Background/Subtle token to the SDK section root and moved the existing centered layout into an inner wrapper. Updated the Key Insight fill and the Specs Strip and card typography.
- Added the Strip background picker, independent Feature and Lifestyle radius controls, and Lifestyle text color and nine-position alignment. Scoped pointer hover motion to Feature cards and Lifestyle images.
- `bun test tests/product-demo.test.ts` passed both tests. The SDK render covers fallbacks, saved colors and positions, radius toggle and restore, and the existing block order and visibility cases. Focused Biome formatting passed for the four changed code files. OMP owns full checks and the 1728/834/430 px browser pass.
- Compared the 18 Figma block nodes, including the parent Background/Subtle (UI) binding. Chromium on the real Quietform SDK Preview showed that the Specs Strip and page were both white before the change, and the default white strip sits over the scoped `#F4F4F6` backdrop afterward. At 1728/834/430 px, the inner widths stayed 1256/722/390 px and the editorial images stayed 596/329/390 by 520 px, with the original mobile DOM order and no page overflow.
- A browser fixture using the SDK renderer verified authored and cleared colors, all nine caption positions, custom radii 23/26 px, square corners when disabled, and a 19 px theme radius fallback. It also verified saved row order and image order, hiding the Lifestyle block, and an explicitly empty child list with old IDs retained.
- Chromium measured scale 1.03 and 300 ms for the Feature card and Lifestyle image on desktop and mouse-capable tablet. Grid geometry, captions, and the overlay stayed fixed. Touch and reduced motion produced no transform. The overlay retains the Theme Settings color and uses the responsive diagonal gradient.
- Real Studio offered Product Description & Demo under Add section; the saved PRODUCT template did not have an instance, so picker edits on its live canvas were not exercised. Format, lint, typecheck/GraphQL, 227 tests, final production build, and `git diff --check` passed.

### Issue #5 Specs Strip, editorial crop, and Lifestyle overlay

- Made Specs Strip availability depend on visible authored Spec Items. Each item displays its matched Shopify value or `0`, with an optional authored label that falls back to the Shopify label and then the specification name. Applied responsive value sizing and word wrapping in the tablet four-column layout.
- Selected `soundx_media_asset.crop_position` in the existing Story media fragment and normalized it for editorial images. Used the static Surface light token and an inset Border subtle line for Key Insight cards.
- Added a 0–100% Lifestyle overlay slider with a 16% default. The original diagonal at 16% now gains a minimum shade across the image at higher settings.
- Production Chromium SDK Preview rendered all six blocks with live Quietform data at 1728/834/430 px. The Strip showed 44 hours, 42 mm dynamic, 0 microphones, and 248 g. At 834 px, the driver value changed from three lines with a split word to two lines with `dynamic` intact. The word also stayed intact at 640/768/1023 px, with no horizontal overflow. Live Editorial media resolved to center and both saved image orders were unchanged.
- The real SDK renderer with saved composition fixtures verified Preview, Design Mode, and storefront output, custom and cleared labels, preserved strip background colors, and hidden/deleted items including `children: []` with stale IDs. Chromium verified a noncenter crop and a bright-image caption at top-left, top-right, and center-right with overlay values of 0%, 16%, and 80% (computed coverage 64–80% for the last value).
- The live Studio PRODUCT template had no saved Demo instance; no draft was modified. Format, lint, typecheck/GraphQL, all 227 tests, production build, and `git diff --check` passed.

## 2026-12-08

### Issue #5 Specs Strip visual and display refinement

- Used the approved read-only Claude measurements for Figma nodes `3976:16133`, `3973:25426`, and `3973:25708`. Set equal grid tracks at the existing 640 px breakpoint and centered the value and label together in each track. Removed the tablet value font clamp so all sizes use Inter 40/44 px at weight 600. Preserved semantic definition-list markup and natural wrapping.
- Applied the driver-size abbreviation in the Strip renderer for the three approved whole-number mm descriptors. Added saved-tree SDK assertions for the shortened Strip output, the full Main Product Specifications text, ambiguous values, and existing label and missing-value fallbacks.
- Targeted Biome formatting completed on the two changed source files and the SDK regression test with no fixes needed.
- OMP owns the browser proofs and the full repository checks. No live Studio draft, Shopify content, or Figma node was edited.

- Chromium SDK Design Mode measured 4/4/1 equal columns at 1728/834/430 px, widths 280/146.5/326 px, 32 px padding, 24 px item gaps, and Inter 40/44 px. With a long dual-size value and an authored long label, the Playtime group's vertical offset from its cell center changed from −118.5/−193/0 px to 0 px at all three widths. No text overflow was observed; rows grew with their content.
- On the same fixture, `50 mm beryllium-coated` displays as `50 mm` in the Strip and stays unchanged in Main Product Specifications. The dual-size value stayed intact, and the missing microphone count remained `0`. The live Quietform Studio canvas was inspected read-only: four 280 px columns, center alignment, and `44 hours`, `42 mm`, `0`, `248 g`. Long-label changes were tested locally in SDK Design Mode, not written to live Studio.
- Format, lint, TypeScript and GraphQL, all 231 tests, production build, and `git diff --check` passed.
