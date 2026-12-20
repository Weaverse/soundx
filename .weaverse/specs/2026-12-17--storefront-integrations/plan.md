# Implementation and verification

1. Compare the existing rating data path with Pilot and Aspen. Verify the Shopify Storefront metafields and Judge.me badge responses using the configured store.
2. Reuse the Contact Us server action, validation, Studio simulation and delivery feedback. Add a direct Resend email request in the server-only delivery module. Missing or invalid Resend settings return unavailable.
3. Verify input and provider failure handling in fixtures. Verify delivery to the intended inbox after the owner supplies a verified sender and sending credentials. Newsletter signups are deferred for this release. Verify that the authored Home and footer panels show the unavailable state and expose no signup controls.

## Resend configuration

- `RESEND_API_KEY` — a sending API key scoped to the verified domain.
- `CONTACT_FROM_EMAIL` — a plain sender address on that domain.
- `CONTACT_TO_EMAIL` — the support or QA inbox that should receive submissions.

Keep values in the local or deployment environment. Register the sender domain and add the DNS records displayed in the [Resend domain setup](https://resend.com/docs/dashboard/domains/introduction).

## Files touched

- `src/lib/contact/delivery.ts` and `src/lib/contact/fields.ts`
- `.env.example` and `tests/fixtures/contact.mjs`
- This spec
