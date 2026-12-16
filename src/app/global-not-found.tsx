import { connection } from "next/server";
import { Suspense } from "react";
import { redirectMissingRequest } from "@/lib/storefront/shopify/not-found";
import RootLayout from "./layout";
import NotFound from "./not-found";

export { metadata } from "./not-found";

async function UnmatchedPage() {
  await connection();
  await redirectMissingRequest();
  return <NotFound />;
}

export default function GlobalNotFound() {
  return (
    <RootLayout>
      <Suspense fallback={null}>
        <UnmatchedPage />
      </Suspense>
    </RootLayout>
  );
}
