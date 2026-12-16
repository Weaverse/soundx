# Contact Us implementation plan

## Composition and ownership

1. Resolve `CUSTOM` / `contact` through the existing request context, SDK metadata helpers and published-page loader. Use the stable empty canvas for missing Design Mode assignments and mount the editor on the client. Preserve repeated query parameters and locale. Reuse layout chrome.
2. Reuse the existing Contact assignment and root. The saved draft contains Page Heading with “Contact Us” as H1 and no breadcrumbs, Contact Page Form, Highlight with `layout=benefit-cards` and left alignment, then Testimonials with `layout=split` and `responsiveProfile=contact`. The route supplies no substitute sections. Hide the existing Map and Promotion in draft only.
3. Keep the form available once in CUSTOM body with no children. Image settings are `image`, `imageAltText` and `imagePosition`. Introduction settings are `heading`, `headingLevel` and `description`. Each of name, email, phone, company and message has Label and Placeholder settings. Submission settings are `submitLabel` and `successMessage`. The default heading is H2 with design typography. Reuse the local 1254px square speaker photo and the existing testimonial media.
4. Keep the default split tablet/mobile presentation and carousel behavior. The shared split stage uses the smaller of Page width and 1400px on desktop. Contact adds compact captions, author text and in-flow navigation below 1024px. Benefit spacing is scoped to the Contact route.

## Design targets

| Viewport | Form node and media | Benefits node and columns | Split node and media-to-stars / quote |
| --- | --- | --- | --- |
| 1728 | 6390:18797, 668 × 603 | 6389:21206, four | 6389:21166, 40 / 40px |
| 834 | 6393:25124, 770 × 448 | 6393:25153, two | 6393:25187, 36 / 36px |
| 430 | 6393:25416, 390 × 278 | 6393:25445, one | 6393:25479, 28 / 64px |

The desktop photo follows form height. Allow longer messages, errors, quotes and translated labels to grow. The form uses 400ms ease-out hover transitions with reduced-motion support. Existing testimonial controls retain their navigation and motion.

## Submission contract

- The public Server Action validates a single text value per field, trims values and lowercases email. Name, email and message are required. Limits in field order are 200, 254, 40, 200 and 5000 characters.
- Set server-only `CONTACT_DELIVERY_URL` to the approved HTTPS webhook and `CONTACT_DELIVERY_TOKEN` to its bearer secret. Missing or invalid configuration returns unavailable. The JSON POST contains only `name`, `email`, `phone`, `company`, `message`. Missing optional fields become empty strings.
- A 2xx response, including 202, confirms endpoint acceptance. Inbox delivery remains unverified. Redirects, network errors and a 10-second timeout fail without automatic retries. Responses contain status and optional field codes only.
- Studio design and preview submissions validate and show a simulation notice without dispatching the webhook. Keep typed values on failures and clear them only on acceptance or successful simulation.

## Verification

See the [work log](work-logs.md) for integrated checks, rendered measurements, Studio edits and draft reopen, mock delivery and preview simulation. The fixture uses the Figma policy text and Headphones slide for comparison; the draft uses neutral shipping copy instead of the outdated $49 claim.

## Deferred work

The merchant must approve the receiving service and inbox or helpdesk, configure the HTTPS transport, and verify a real message reaches its destination. Approve policy claims and actual testimonial content before publication. No external delivery, publication or deployment was performed.

## Files touched

- `src/app/contact/{page.tsx,studio-canvas.tsx,contact.css,actions.ts}`, `src/proxy.ts`
- `src/lib/weaverse/{studio-params.ts,components.ts,section-schemas.ts}`
- `src/lib/contact/{fields.ts,delivery.ts}`, `src/lib/i18n/static-content.ts`, `.env.example`
- `src/sections/contact-page-form/{index.tsx,schema.ts,form.css}`
- `src/sections/testimonials/{index.tsx,schema.ts,testimonials.css}`
- `tests/contact.test.ts`, `tests/fixtures/contact.mjs`, `tests/testimonials.test.ts`
- `tests/fixtures/weaverse-server.mjs` (shared registry contract)
- This spec's README, plan and work log.
