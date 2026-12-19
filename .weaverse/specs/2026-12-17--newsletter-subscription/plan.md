# Implementation and verification

Historical experiment. See the [current integration plan](../2026-12-17--storefront-integrations/plan.md) for the release scope.

1. Review the shared Newsletter and footer form patterns in SoundX and compare Forward and Pilot. Forward's server integrations use a nullable provider (`65900ed`, `src/lib/storefront/integrations.ts`). Pilot's footer creates Klaviyo profiles (`21e920c0`, `app/routes/api/klaviyo.ts`).
2. Use [Klaviyo Bulk Subscribe Profiles](https://developers.klaviyo.com/en/reference/bulk_subscribe_profiles) for marketing consent and list membership. Preserve the configured list's opt-in behavior.
3. Validate and simulate Studio submissions before delivery. Keep the list ID and API key in server configuration. Return a specific result for accepted, unconfigured, invalid and failed requests.
4. Run repository checks and verify the request contract with a provider fixture. Test the homepage and footer against an approved test list after credentials are configured. For double opt-in, open the confirmation email and verify the test profile in the list after confirming.

## Configuration

- `KLAVIYO_PRIVATE_API_KEY` — private key with `lists:write`, `profiles:write` and `subscriptions:write`.
- `KLAVIYO_NEWSLETTER_LIST_ID` — ID of the test or production Newsletter list. Use a dedicated testing list and [double opt-in](https://help.klaviyo.com/hc/en-us/articles/115005251108) to verify ownership of email addresses before subscription. Keep the values in the server environment.

The Klaviyo subscription API can lift certain suppressions when a profile opts in. Use it only for the explicit signup flow. The form preserves the list's opt-in workflow. Branded sending domain setup belongs to Klaviyo's email configuration.

## Files touched

- `.env.example` and `src/lib/newsletter/`
- `src/sections/newsletter/blocks.tsx` and `src/components/footer/newsletter.tsx`
- `src/lib/i18n/static-content.ts` and `src/lib/weaverse/settings/footer.ts`
- Newsletter test and fixture
- This spec
