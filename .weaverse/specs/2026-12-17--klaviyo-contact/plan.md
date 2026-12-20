# Configuration and verification

Historical experiment. See the [current integration plan](../2026-12-17--storefront-integrations/plan.md) for the release scope.

1. In the Preview deployment for the Issue #7 branch, set `CONTACT_DELIVERY_PROVIDER=klaviyo` and store `KLAVIYO_PRIVATE_API_KEY` with `events:write` as a Vercel Secret. The provider selector permits explicit Resend selection and retains existing behavior when blank. The Klaviyo delivery path needs no list ID.
2. Create the `SoundX Contact Form Submitted` metric by recording a synthetic event on the designated test profile. The API's backfill flag allows a setup event to be recorded without triggering flows.
3. In Klaviyo, create a metric-triggered Flow for `SoundX Contact Form Submitted`. Add an Internal Alert and configure the support inbox as its recipient. Saving a new recipient sends an opt-in request. Verify recipient confirmation before activating the alert for the end-to-end test.
4. Use the Flow's event variables `event.name`, `event.email`, `event.phone`, `event.company`, and `event.message` in the alert body. Test the rendering of plain-text submissions and preserve any existing sender configuration. The shopper email is in the alert body for replies.
5. Submit one synthetic contact on a configured Preview deployment. Verify the metric activity, the Flow's Sent result, and receipt of the matching notice. Check the error and missing-configuration states and the Studio simulation with local fixtures.
6. Configure production only after the preview check and authorized release. A branded sending domain aligned with `weaverse.io` requires DNS changes.

## References

- [Create Event](https://developers.klaviyo.com/en/reference/create_event)
- [Metric-triggered flow](https://help.klaviyo.com/hc/en-us/articles/360003057151)
- [Internal Alert](https://help.klaviyo.com/hc/en-us/articles/360050242251)
- [Vercel Secret environment variables](https://vercel.com/changelog/environment-variables-now-use-config-and-secret-types)

## Files touched

- `.env.example`
- `src/lib/contact/delivery.ts`
- `src/sections/contact-page-form/schema.ts`
- `tests/fixtures/contact.mjs`
- This spec
