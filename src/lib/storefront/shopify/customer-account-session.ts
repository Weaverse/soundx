import "server-only";

import type {
  ReadonlyCustomerSessionManager,
  WritableCustomerSessionManager,
} from "@shopify/hydrogen/customer-account";

import {
  deriveSessionKey,
  openSession,
  readSessionCookie,
  sealSession,
  serializeSessionCookie,
  serializeSessionDeletion,
} from "./customer-account-cookie";

type SessionCookieOptions = {
  cookieHeader: string | null;
  sessionSecret: string;
};

async function readSession({
  cookieHeader,
  sessionSecret,
}: SessionCookieOptions) {
  let key = await deriveSessionKey(sessionSecret);
  let cookie = readSessionCookie(cookieHeader);
  let data = cookie ? ((await openSession(cookie, key, Date.now())) ?? {}) : {};
  return { data, key };
}

export async function createReadonlyCustomerSessionManager(
  options: SessionCookieOptions,
): Promise<ReadonlyCustomerSessionManager> {
  let { data } = await readSession(options);
  return { getSessionItem: (name) => data[name] };
}

export async function createCustomerSessionManager({
  storefrontOrigin,
  ...cookieOptions
}: SessionCookieOptions & { storefrontOrigin: string }) {
  let { data, key } = await readSession(cookieOptions);
  let changed = false;

  return {
    getSessionOrigin: () => storefrontOrigin,
    getSessionItem: (name) => data[name],
    setSessionItem(name, value) {
      data = { ...data, [name]: value };
      changed = true;
    },
    removeSessionItem(name) {
      delete data[name];
      changed = true;
    },
    async commit(): Promise<HeadersInit> {
      if (!changed) return {};

      let value =
        Object.keys(data).length === 0
          ? serializeSessionDeletion({ secure: true })
          : serializeSessionCookie(await sealSession(data, key, Date.now()), {
              secure: true,
            });

      changed = false;
      return { "Set-Cookie": value };
    },
  } satisfies WritableCustomerSessionManager;
}
