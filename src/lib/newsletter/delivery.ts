import "server-only";

const KLAVIYO_SUBSCRIPTIONS_URL =
  "https://a.klaviyo.com/api/profile-subscription-bulk-create-jobs";

export async function deliverNewsletterSubscription(email: string) {
  let apiKey = process.env.KLAVIYO_PRIVATE_API_KEY?.trim();
  let listId = process.env.KLAVIYO_NEWSLETTER_LIST_ID?.trim();
  if (!apiKey || !listId) return "unavailable";

  try {
    let response = await fetch(KLAVIYO_SUBSCRIPTIONS_URL, {
      method: "POST",
      headers: {
        Authorization: `Klaviyo-API-Key ${apiKey}`,
        Accept: "application/vnd.api+json",
        "Content-Type": "application/vnd.api+json",
        revision: "2026-10-15",
      },
      body: JSON.stringify({
        data: {
          type: "profile-subscription-bulk-create-job",
          attributes: {
            custom_source: "SoundX newsletter",
            profiles: {
              data: [
                {
                  type: "profile",
                  attributes: {
                    email,
                    subscriptions: {
                      email: { marketing: { consent: "SUBSCRIBED" } },
                    },
                  },
                },
              ],
            },
          },
          relationships: {
            list: { data: { type: "list", id: listId } },
          },
        },
      }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });

    return response.status === 202 ? "accepted" : "failed";
  } catch {
    return "failed";
  }
}
