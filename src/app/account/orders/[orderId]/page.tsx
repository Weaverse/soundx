import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { readAccountAccess } from "@/lib/storefront/shopify/customer-account-access";
import { readAccountOrder } from "@/lib/storefront/shopify/customer-account-order";
import { toSearchParams } from "@/lib/weaverse/request-info";
import { AccessPanel } from "../../access-panel";
import { AccountCopy } from "../../account-copy";
import { orderRequest } from "../../account-navigation";
import { OrderDetail } from "../order-detail";
import "../../account.css";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
  referrer: "same-origin",
};

type Props = PageProps<"/account/orders/[orderId]">;

async function OrderContent({ params, searchParams }: Props) {
  await connection();
  let route = orderRequest(
    (await params).orderId,
    toSearchParams(await searchParams),
  );
  if (!route) notFound();
  if (route.preview) return <AccessPanel state="preview" />;
  let { returnTo, refresh } = route;
  if (route.loginFailed)
    return <AccessPanel state="signInFailed" returnTo={returnTo} />;

  let access = await readAccountAccess((await headers()).get("cookie")).catch(
    () => null,
  );
  if (!access || access.state === "unavailable")
    return <AccessPanel state="unavailable" returnTo={returnTo} />;
  if (access.state === "signed-out") redirect(route.login);
  if (access.state === "signed-in") {
    let result = await readAccountOrder(access, route.id);
    if (result.state === "missing") notFound();
    if (result.state === "failed")
      return <AccessPanel state="loadError" returnTo={returnTo} />;
    if (result.state === "ready")
      return (
        <OrderDetail
          order={result.data}
          savings={result.savings}
          back={route.back}
        />
      );
  }
  if (refresh) redirect(refresh);
  return <AccessPanel state="sessionExpired" returnTo={returnTo} />;
}

export default function OrderPage(props: Props) {
  return (
    <main className="account-page account-order-page">
      <Suspense
        fallback={
          <p role="status">
            <AccountCopy name="orderLoading" />
          </p>
        }
      >
        <OrderContent {...props} />
      </Suspense>
    </main>
  );
}
