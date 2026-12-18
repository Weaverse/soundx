import "server-only";

import { type ContactMessage, type ContactResult, validEmail } from "./fields";

const KLAVIYO_EVENTS_ENDPOINT = "https://a.klaviyo.com/api/events";
const KLAVIYO_CONTACT_METRIC = "SoundX Contact Form Submitted";

const RESEND_EMAIL_ENDPOINT = "https://api.resend.com/emails";

export async function deliverContact(
  message: ContactMessage,
): Promise<ContactResult> {
  let provider = process.env.CONTACT_DELIVERY_PROVIDER?.trim();
  if (provider === "klaviyo") return deliverKlaviyoContact(message);
  if (provider && provider !== "resend") return { status: "unavailable" };

  let resendKey = process.env.RESEND_API_KEY?.trim();
  let from = process.env.CONTACT_FROM_EMAIL?.trim();
  let to = process.env.CONTACT_TO_EMAIL?.trim();
  let useResend = provider === "resend" || Boolean(resendKey || from || to);

  let endpoint = process.env.CONTACT_DELIVERY_URL?.trim();
  let token = process.env.CONTACT_DELIVERY_TOKEN?.trim();
  let url = endpoint && URL.canParse(endpoint) ? new URL(endpoint) : null;
  let delivery: { url: string; token: string; body: object };

  if (useResend) {
    if (!resendKey || !from || !to || !validEmail(from) || !validEmail(to))
      return { status: "unavailable" };
    delivery = {
      url: RESEND_EMAIL_ENDPOINT,
      token: resendKey,
      body: {
        from,
        to: [to],
        reply_to: message.email,
        subject: "SoundX contact form submission",
        text: [
          `Name: ${message.name}`,
          `Email: ${message.email}`,
          ...(message.phone ? [`Phone: ${message.phone}`] : []),
          ...(message.company ? [`Company: ${message.company}`] : []),
          "",
          message.message,
        ].join("\n"),
      },
    };
  } else {
    if (!token || url?.protocol !== "https:" || url.username || url.password)
      return { status: "unavailable" };
    delivery = { url: url.href, token, body: message };
  }

  try {
    let response = await fetch(delivery.url, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${delivery.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(delivery.body),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return { status: "failed" };
    if (useResend) {
      let receipt: { id?: unknown } | null = await response.json();
      if (typeof receipt?.id !== "string" || !receipt.id.trim())
        return { status: "failed" };
    }
    return { status: "accepted" };
  } catch {
    return { status: "failed" };
  }
}

async function deliverKlaviyoContact(
  message: ContactMessage,
): Promise<ContactResult> {
  let apiKey = process.env.KLAVIYO_PRIVATE_API_KEY?.trim();
  if (!apiKey) return { status: "unavailable" };

  try {
    let response = await fetch(KLAVIYO_EVENTS_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Klaviyo-API-Key ${apiKey}`,
        Accept: "application/vnd.api+json",
        "Content-Type": "application/vnd.api+json",
        revision: "2026-10-15",
      },
      body: JSON.stringify({
        data: {
          type: "event",
          attributes: {
            unique_id: crypto.randomUUID(),
            metric: {
              data: {
                type: "metric",
                attributes: { name: KLAVIYO_CONTACT_METRIC },
              },
            },
            profile: {
              data: { type: "profile", attributes: { email: message.email } },
            },
            properties: message,
          },
        },
      }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    return { status: response.status === 202 ? "accepted" : "failed" };
  } catch {
    return { status: "failed" };
  }
}
