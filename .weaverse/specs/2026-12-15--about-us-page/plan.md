# Implementation and acceptance

## Route and Studio

1. Resolve CUSTOM `/about` with handle `about` once per serialized request query using React cache. Let the existing request context and SDK carry locale and page assignment. Keep ordinary and repeated values in the page context. Only Studio fields cross the proxy’s theme headers.
2. Use SDK SEO helpers for title, descriptions, social metadata and robots. Fall back to the localized About Us title and the site origin plus `/about` for blank title or missing/invalid HTTP(S) canonical.
3. Use the existing canvas allowlist and stable missing-page Design Mode root. Missing published content calls `notFound()`. Empty children, deleted items and hidden items remain absent. Keep the subtle background inside the theme shell.
4. In Design Mode, mount the composition on the client because the SDK can render schema defaults on the server before Studio restores the saved draft. Keep storefront rendering on the server.
5. Register independent sections and opt-in variants, then author the five sections on the existing Studio root.

Forward `65900ed310642634d5d66359783f703ba6b31dfd` supplies the Studio canonical precedence in `src/app/[locale]/[...slug]/page.tsx` and the callout model in `src/sections/editorial-callout/schema.ts`. Pilot `21e920c0c2ce87c516a089f2aad0d543a02f8066` supplies CUSTOM and Design Mode examples in `app/routes/catch-all.tsx` and `app/weaverse/index.tsx`, plus the Google embed and directions pattern in `app/sections/map.tsx`. SoundX uses an explicit route and its existing SDK adapter.

## Draft fields in order

Use `headingLevel=design-default` for all heading controls. Retain the real main root. Hide the obsolete example Map in the draft, not in the public composition.

1. `page-heading` — `heading` = “About Us”. One CUSTOM body section, default H1. Breadcrumbs are hidden in 6390:19019, 6393:19032 and 6393:24603.
2. `image-with-text-split` — `variant=editorial`, `verticalPadding=design-default`. Use the following children in order.
   - `image-with-text-split--subheading.content` = “OUR STORY”
   - `image-with-text-split--heading.content` = “Good sound belongs in everyday life.”
   - First `image-with-text-split--paragraph.content` = “SOUNDX brings together headphones, speakers, and home audio for the ways you actually listen. From the morning commute to movie night, we help you find gear that fits your space, routine, and budget.”
   - Second `image-with-text-split--paragraph.content` = “We make audio easier to shop by explaining what you’ll hear, how it works, and what you can skip.”
   - `image-with-text-split--button` — `label` = “Explore collections”, `url=/collections`
   - `image-with-text-split--image` — select the uploaded photo in `desktopImage`, clear `mobileImage`, set `imagePosition=center center`. Suggested `imageAltText` is “Person relaxing at home wearing over-ear headphones”. Source image hash is `8f10d834e616aa3c1c800736d3ff60aded7846b0`.
3. `highlight` — `layout=principle-cards`, `useContentBlocks=true`, `headingAlignment=left`. Add `highlight--heading.heading` = “What guides us” and three `highlight-benefit` children with `markerType=text`, `icon=package`, empty `subheading`, and `cardLabel`, `heading`, `description` from [the approved 01–03 table](../2026-12-15--what-guides-us/plan.md#authored-about-content).
4. `map` — `layout=split`, `height=design-default`, empty `address`. Overlay-only `alignment` has no effect. Set `map--heading.content` = “Find our store”, `map--address.label` = “ADDRESS”, `map--opening-hours.label` = “OPENING HOURS”, blank `map--opening-hours.content` and `map--directions.label` = “Get Directions”. With no address the storefront hides the section. Studio retains guidance. Use real merchant details before enabling the Google map.
5. `contact-cta` — `heading` = “Not sure where to start?”, `body` = “Tell us what you listen to and where. We’ll help you narrow down the options.”, `buttonLabel` = “Contact Us”. The preset leaves `buttonLink` empty. The draft uses `/contact`, a known 404. Leave `backgroundColor` empty for the theme card background and keep `contentWidth` and `verticalPadding` at `design-default`.

## Visual acceptance

Figma file `oJ1u6eu6ZPxP9FY3BFcipu`. Dimensions below are design targets in CSS pixels. Content has a 1400 maximum including 32 gutters, reduced to 20 on mobile. Allow long text to increase heights.

| Target | Desktop 6390:18689, 1728 | Tablet 6393:19026, 834 | Mobile 6393:24597, 430 |
| --- | --- | --- | --- |
| Heading | 6390:18693, 44/55, 40 above and 32 below | 6393:19030, 37/48.1, 40 and 24 | 6393:24601, 37/48.1, 28 and 24 |
| Story | 6390:18694, 732 + 604 × 544 | 6393:19037, 417 + 353 × 528 | 6393:24608, 390 × 528 then 390 × 332 |
| Principles | 6390:18695, 410 high | 6393:19049, 461 | 6393:24620, 761 |
| Map | 6390:19127, 440 + 896 × 416 | 6393:19065, 770 × 184 then 770 × 358 | 6393:24636, 390 × 290 then 390 × 181 |
| Contact | 6390:18696, 1336 × 129 | 6393:19080, 770 × 145 | 6393:24651, 390 × 202 |

Check the three primary buttons at 167, 136 and 115 wide by 49 high, hover color at 400 ms ease-out and reduced motion. Inspect intermediate widths near 768 and 1024. The split Map reserves at least 360 for desktop details. Google’s marker and tiles differ from the static Figma reference.

## Verification and deferred work

See the [work log](work-logs.md) for the full checks, browser measurements and saved Studio draft. Defer publication, real store details and the Contact route.

## Files touched

- `src/app/about/`, `src/app/layout.tsx`, `src/proxy.ts`, `src/lib/i18n/static-content.ts`
- `src/lib/weaverse/{studio-params,components,section-schemas}.ts`
- `src/sections/{page-heading,contact-cta,image-with-text-split,map}/` and `src/sections/section-action.tsx`
- `tests/{about,image-with-text-split,map}.test.ts`, `tests/fixtures/{about,theme-layout,weaverse-server}.mjs`
- This spec folder.
