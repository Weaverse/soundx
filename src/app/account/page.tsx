import { CUSTOMER_ACCOUNT_LOGIN_PATH } from "@shopify/hydrogen/customer-account";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { readAccountAccess } from "@/lib/storefront/shopify/customer-account-access";
import { readAccountDashboard } from "@/lib/storefront/shopify/customer-account-dashboard";
import { toSearchParams } from "@/lib/weaverse/request-info";
import { studioParams } from "@/lib/weaverse/studio-params";
import { AccountCopy } from "./account-copy";
import { AccountDashboard } from "./account-dashboard";
import {
  accountPaging,
  accountRefreshUrl,
  accountUrl,
} from "./account-navigation";
import "./account.css";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: "same-origin",
};

function AccessPanel({
  state,
  returnTo = "/account",
}: {
  state:
    | "preview"
    | "unavailable"
    | "loadError"
    | "sessionExpired"
    | "signedOut"
    | "signInFailed";
  returnTo?: string;
}) {
  let error = state !== "preview" && state !== "signedOut";
  let signIn =
    state === "signedOut" ||
    state === "signInFailed" ||
    state === "sessionExpired";
  return (
    <div className="account-card grid justify-items-start gap-3">
      <p role={error ? "alert" : undefined}>
        <AccountCopy name={state} />
      </p>
      {state === "signInFailed" && (
        <p>
          <AccountCopy name="signedOut" />
        </p>
      )}
      {signIn && (
        <a
          className="account-link"
          href={`${CUSTOMER_ACCOUNT_LOGIN_PATH}?return_to=${encodeURIComponent(returnTo)}`}
        >
          <AccountCopy name="signIn" />
        </a>
      )}
      {(state === "loadError" || state === "unavailable") && (
        <a className="account-link" href={returnTo}>
          <AccountCopy name="retry" />
        </a>
      )}
    </div>
  );
}

async function AccountAccess({
  searchParams,
}: Pick<PageProps<"/account">, "searchParams">) {
  await connection();
  let params = await searchParams;
  if (studioParams(toSearchParams(params)).length)
    return <AccessPanel state="preview" />;

  let paging = accountPaging(params);
  let returnTo = accountUrl(paging);
  let access: Awaited<ReturnType<typeof readAccountAccess>>;
  try {
    access = await readAccountAccess((await headers()).get("cookie"));
  } catch {
    return <AccessPanel state="unavailable" returnTo={returnTo} />;
  }
  if (access.state === "unavailable")
    return <AccessPanel state="unavailable" returnTo={returnTo} />;
  if (access.state === "signed-in") {
    let dashboard = await readAccountDashboard(access, paging);
    return dashboard.state === "ready" ? (
      <AccountDashboard data={dashboard.data} paging={paging} locale="en-US" />
    ) : (
      <AccessPanel
        state={
          dashboard.state === "unauthorized" ? "sessionExpired" : "loadError"
        }
        returnTo={returnTo}
      />
    );
  }
  if (access.state === "refreshable") {
    let refreshUrl = accountRefreshUrl(paging, params.refreshed);
    if (refreshUrl) redirect(refreshUrl);
    return <AccessPanel state="sessionExpired" returnTo={returnTo} />;
  }
  return (
    <AccessPanel
      state={params.login === "failed" ? "signInFailed" : "signedOut"}
      returnTo={returnTo}
    />
  );
}

export default function AccountPage({ searchParams }: PageProps<"/account">) {
  return (
    <main className="account-page">
      <h1 className="font-heading text-heading-h3">
        <AccountCopy name="heading" />
      </h1>
      <Suspense
        fallback={
          <p role="status">
            <AccountCopy name="loading" />
          </p>
        }
      >
        <AccountAccess searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
