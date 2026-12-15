import "server-only";

import type { ContactMessage, ContactResult } from "./fields";

export async function deliverContact(
  message: ContactMessage,
): Promise<ContactResult> {
  let endpoint = process.env.CONTACT_DELIVERY_URL?.trim();
  let token = process.env.CONTACT_DELIVERY_TOKEN?.trim();
  let url = endpoint && URL.canParse(endpoint) ? new URL(endpoint) : null;
  if (!token || url?.protocol !== "https:" || url.username || url.password) {
    return { status: "unavailable" };
  }

  try {
    let response = await fetch(url.href, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(message),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10_000),
    });
    return { status: response.ok ? "accepted" : "failed" };
  } catch {
    return { status: "failed" };
  }
}
