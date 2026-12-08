# Product Description & Demo implementation

## Composition and rendering

1. Register the section and its block schemas with both Weaverse registries. Use a single preset and preserve the saved tree. The editorial blocks bind independently to `row1` and `row2`. Image order controls DOM and visual order together.
2. Pass normalized Shopify content through the typed PDP `dataContext`. Reuse the existing specification result for Main Product and the Specs Strip, requesting the intro only when Main Product Specifications is available to the current composition or editor.
3. Keep the two Main Product disclosures native. Both chevrons point up when closed and down when open. The shared 1px divider and the reduced-motion rule stay in the existing disclosure styles.

## Current Shopify contract

The server reads `Product.metafield(namespace: "content", key: "product_story")`
by product handle. The `metaobject_reference` resolves to `soundx_product_story`.
The existing PRODUCT section uses the authored entries through the existing
`ProductDemo` data boundary.

| Definition | Key | Shopify field type | Use |
| --- | --- | --- | --- |
| `soundx_product_story` | `headline` | `single_line_text_field` | Hero headline |
| | `introduction` | `multi_line_text_field` | Hero copy |
| | `features_heading`, `moments_heading` | `single_line_text_field` | Feature Breakdown and Lifestyle Banner headings |
| | `story_blocks` | `list.metaobject_reference` | First 2 `soundx_story_block` entries. Keep the original slots when a reference is absent or invalid. |
| | `features` | `list.metaobject_reference` | First 9 `soundx_story_feature` entries in authored order |
| | `moments` | `list.metaobject_reference` | First 3 `soundx_story_moment` entries in authored order |
| `soundx_story_block` | `heading`, `highlight_heading` | `single_line_text_field` | Editorial and insight headings |
| | `description` | `rich_text_field` | Editorial copy, parsed into structured blocks on the server |
| | `highlight_description` | `multi_line_text_field` | Insight copy |
| | `media` | `metaobject_reference` | Reference to `soundx_media_asset` |
| `soundx_story_feature` | `heading`, `icon_key` | `single_line_text_field` | Card title and key for a static theme glyph |
| | `description` | `multi_line_text_field` | Card copy |
| `soundx_story_moment` | `heading` | `single_line_text_field` | Card title |
| | `description` | `multi_line_text_field` | Card caption |
| | `media` | `metaobject_reference` | Reference to `soundx_media_asset` |
| `soundx_media_asset` | `image` | `file_reference` | `MediaImage.image { url altText }` with a valid HTTPS URL |
| | `alt_text` | `single_line_text_field` | Overrides image alt when supplied, including explicitly blank text |

The Hero falls back independently to the product title and plain text from
`info.summary` (single-line or multi-line text). Feature and Lifestyle headings
prioritize any nonblank saved Weaverse heading, then the per-product Story field,
then the existing theme label. Both Studio overrides default to blank.

Editorial rows render with a heading or valid rich copy. Rich copy supports
paragraphs, bold, italics, safe links, lists, and headings. Empty or malformed copy
adds no spacing. Moments require a heading and an eligible image. Features require
a heading and description. An unknown icon key leaves the card text visible.

The supplied Storefront responses each contain two Story blocks, six features, and
three moments. Quietform pairs “Noise Control That Adapts” with
`soundx-headphones-arc-one-obsidian-angle-01.webp` and “Detail Without Fatigue”
with `soundx-headphones-studio-one-pro-onyx-angle-01.webp`. Pulse Mini uses the
authored Pulse One and Move Pro images. Ear Cushions uses the authored Charge
Base and Headphone Stand images.

### Superseded Shopify contract (historical)

The original proposal below is superseded by the existing Story definitions.

Configure a Product metafield `soundx.product_demo` of type `metaobject_reference` restricted to `soundx_product_demo`. Add Storefront public read access to the Product metafield and all referenced metaobject definitions. Publish active entries when the publishable capability is enabled. Image fields reference Shopify Files restricted to images with optional Shopify image alt text.

| Definition | Key | Shopify field type | Contents |
| --- | --- | --- | --- |
| `soundx_product_demo` | `headline` | `single_line_text_field` | Optional Hero headline |
| | `subheading` | `multi_line_text_field` | Optional Hero copy |
| | `editorial_row_1`, `editorial_row_2` | `metaobject_reference` | Independent references to `soundx_demo_editorial_row` |
| | `features` | `list.metaobject_reference` | Ordered references to `soundx_demo_feature`, first 9 |
| | `scenarios` | `list.metaobject_reference` | Ordered references to `soundx_demo_scenario`, first 3 |
| `soundx_demo_editorial_row` | `title`, `insight_title` | `single_line_text_field` | Optional editorial and insight headings |
| | `copy`, `insight_body` | `multi_line_text_field` | Plain text |
| | `image` | `file_reference` | Optional Shopify image |
| `soundx_demo_feature` | `title` | `single_line_text_field` | Required to render |
| | `description` | `multi_line_text_field` | Required to render |
| | `icon` | `single_line_text_field` | Optional key from the list below |
| `soundx_demo_scenario` | `title` | `single_line_text_field` | Required to render |
| | `caption` | `multi_line_text_field` | Optional caption |
| | `image` | `file_reference` | Shopify image required to render |

Icon keys are `volume-x`, `battery-charging`, `headphones`, `sliders`, `radio`, and `heart`. The reader accepts typed MediaImage references with HTTPS URLs. An editorial row requires either a title or body copy. It can render text alone when the image is unavailable.

An example Product metafield for `sonic-quietform` would reference a `soundx_product_demo` entry with handle `quietform-demo`. Its `editorial_row_1` could reference an entry with `title: "Noise Cancellation Technology"`, `copy: "A closer look at everyday listening."`, and `image: gid://shopify/MediaImage/101`. Its `features` could reference a feature with `title: "Battery life"`, `description: "Up to 44 hours of playtime."`, and `icon: "battery-charging"`. Its `scenarios` could reference an entry with `title: "Commuting"`, `caption: "Take your music across town."`, and `image: gid://shopify/MediaImage/102`. Example GIDs illustrate the reference type. Shopify stores actual references as GIDs and list references as ordered arrays of GIDs.

The Hero falls back to the product title and plain text from `info.summary` (single-line or multi-line text). The existing Main Product summary continues to use its existing source.

## Specifications

The Specs Strip reads `info.specifications` with the existing groups and items reader. Each preset item chooses an exact catalog key. The catalog provides `playtime`, `driver_size`, and `weight` for Quietform (44 hours, 42 mm dynamic, 248 g) and Pulse Mini (18 hours, 45 mm full-range, 0.62 kg). The `microphone_count` item accepts a whole-number count from that exact key. A missing value displays `0`. Authored labels take precedence over Shopify labels and the built-in specification names.

The Strip displays only the measurement when `driver_size` consists of a whole number in mm followed by `beryllium-coated`, `dynamic`, or `full-range`. Ranges, multiple measurements, decimals, qualifiers, and unfamiliar descriptors display verbatim. Main Product Specifications displays the original catalog text.

The Strip uses 32 px padding, 24 px grid gaps, and 8 px between each value and label. It has four equal columns from the existing 640 px breakpoint and a single column below it. The Figma Strip widths of 1256, 722, and 390 px give item widths of 280, 146.5, and 326 px. Each value and label are centered together in the grid cell. Values use Inter 40 px with a 44 px line height and weight 600 at every size. Long text wraps within its track, and rows grow with the content.

## Product Demo polish

- The section uses the Figma parent’s Background/Subtle token across the full width. The centered layout retains 1256/722/390 px usable widths at 1728/834/430 px and a 40 px block gap. Key Insight uses Outlined Background Hover.
- The Specs Strip uses Theme Background when its optional Background color is cleared. Feature Breakdown and Lifestyle each have an Enable radius switch and a 0–40 px radius slider. A radius of 0 follows the theme when enabled. Disabling the switch squares the corners and preserves the saved slider value.
- Lifestyle uses a native nine-position control with a bottom-left default and an optional Text color for tile titles and captions. The diagonal overlay and caption stay stationary while the photo scales. Feature cards and Lifestyle photos scale to 1.03 over 300 ms with ease-out on hover-capable fine pointers when reduced motion is off. This interaction comes from the SoundX request.

## Verification

- Run `bun test tests/product-demo.test.ts` for the actual SDK renderer, shared loader gates, and query validation against the installed Storefront schema.
- For a browser production preview, use a scratch checkout and set the template payload and data context for `sonic-quietform` from `createQuietformDemoPage()` and `QUIETFORM_DEMO_CONTEXT` in `tests/fixtures/product-demo.ts`. Replace the inputs to the existing `WeaversePage` call in that scratch PDP route and run `bun run build` followed by `bun run start`. Open `/products/sonic-quietform` with no preview query. Remove the scratch override after QA. The fixture uses repository photos and preserves the two disclosures for checking keyboard interaction.
- Compare 1728, 834, and 430 px. Inspect `[data-wv-type="product-demo"]`, `[data-slot="row1"]`, `[data-slot="row2"]`, `.soundx-demo-strip dl`, `.soundx-demo-feature`, and `.soundx-demo-scenario`. Check the two `.soundx-mp-disclosure summary svg` rotations and the shared divider with both disclosures open and closed.
- For the Specs Strip refinement, compare equal track widths and 40/44 px values at 1728, 834, and 430 px. Check the group midpoints of `36 hours` and `Playtime` against a wrapped driver value and label on desktop and tablet. Inspect `.soundx-demo-spec`, its `dt` and `dd`, and the original driver value in `.soundx-mp-specification-group`. Check for horizontal overflow and retain the measured text and grid bounds.
- Check Studio selection, block order and visibility, editorial slot and image order editing, nested Specs Strip editing, and saving and reopening an explicitly cleared list.
- For Issue #5, check the authored Story on `/products/sonic-quietform`,
  `/products/sonic-pulse-mini`, and `/products/sonic-ear-cushions`. Inspect
  `.soundx-demo-hero`, `[data-slot="row1"] .soundx-demo-editorial-media img`,
  `[data-slot="row2"] .soundx-demo-editorial-media img`,
  `.soundx-demo-editorial-text > p.soundx-demo-copy`,
  `[data-wv-type="product-demo--features"] .soundx-demo-icon svg`,
  `.soundx-demo-scenario img`, and `.soundx-demo-strip dl`. In Studio,
  test heading overrides, clearing, block selection, moving, and hiding in the
  draft session. The Issue #5 verification does not include saving or publishing.

## Deferred work

Creating Shopify definitions, populating entries, and editing or publishing the saved Studio composition were not part of this change. The photo fixture is isolated in tests and uses existing local assets.

## Files touched

- PDP route, typed Main Product data context, and Main Product disclosure stylesheet
- Shopify Demo reader and serializable Demo content types
- Weaverse product data coordinator, visibility helper, client registry, and shared schema list
- Product Demo render components, schemas, and scoped stylesheet
- SDK renderer and reader fixtures and registry contract test
