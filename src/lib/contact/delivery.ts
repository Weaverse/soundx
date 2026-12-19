import "server-only";

import { type ContactMessage, type ContactResult, validEmail } from "./fields";

const RESEND_EMAIL_ENDPOINT = "https://api.resend.com/emails";

export async function deliverContact(
  message: ContactMessage,
): Promise<ContactResult> {
  let apiKey = process.env.RESEND_API_KEY?.trim();
  let from = process.env.CONTACT_FROM_EMAIL?.trim();
  let to = process.env.CONTACT_TO_EMAIL?.trim();

  if (!apiKey || !from || !to || !validEmail(from) || !validEmail(to))
    return { status: "unavailable" };

  try {
    let response = await fetch(RESEND_EMAIL_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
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
      }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) return { status: "failed" };

    let receipt: { id?: unknown } | null = await response.json();
    return typeof receipt?.id === "string" && receipt.id.trim()
      ? { status: "accepted" }
      : { status: "failed" };
  } catch {
    return { status: "failed" };
  }
}
