# Work log

## 2026-12-17

- Compared the existing server-only Resend and Newsletter adapters and the Klaviyo and Vercel documentation. Reused the existing Contact Server Action and its Studio and origin boundaries. Read the installed Next.js Server Action security guidance and the Weaverse Next.js and Hydrogen Smoke Test guidance for the server boundary and verification.
- Added opt-in Klaviyo delivery using the existing server environment key. The adapter sends one event with a unique ID and the validated contact fields. Updated the default success copy to acknowledge submission. Expanded the Contact fixture to verify the request, provider rejection and timeout, missing configuration, preview isolation, and compatibility with existing delivery.
- On Bun 1.3.14 and Node.js 24.14.1, lint, TypeScript, GraphQL validation, production build and all 267 tests passed. The changed files passed Biome and the patch passed Git whitespace checks. The repository-wide formatting command still reports the pre-existing indentation edit in `src/sections/collection/loader.ts`.
- The local browser reported three missing required fields on an empty /contact form and displayed the expected simulation feedback after a valid Section Preview submission. Client build assets contained neither the Klaviyo secret variable name nor the Contact event endpoint.
- Created the [SoundX Contact Form draft](https://www.klaviyo.com/flow/YuMZsv/edit). The custom metric and alert recipient are pending. Automatic approval review rejected a non-sending backfill test on the existing test profile until the event payload and write are explicitly approved. No test event or alert email was sent.

- Selected Klaviyo in the local environment and verified that the server key is present without displaying it.
- Seeded one synthetic backfill event. Klaviyo returned HTTP 202 and exposed the metric `SoundX Contact Form Submitted` (`TNsTNJ`). The backfill does not trigger flows.
- Saved the metric as the trigger on the draft SoundX Contact Form Flow with re-entry enabled. Prepared a Day 0 Internal Alert with the contact fields and the address for a merchant follow-up. Saving the alert is pending selection and confirmation of the merchant inbox. Live delivery and the merchant reply are reserved for manual acceptance testing.
- Saved the Day 0 Internal Alert with the approved merchant recipient and confirmed the subject appeared on the Flow action. Klaviyo requires inbox opt-in before delivery. Awaiting merchant confirmation before switching the Flow to Live.
- Klaviyo confirmed the authorized merchant inbox. Switched the Day 0 Internal Alert to Live and verified that both the Flow and the action show Live. The merchant will verify alert delivery and reply using the local Contact form.
