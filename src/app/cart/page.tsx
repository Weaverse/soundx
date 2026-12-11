import { headers } from "next/headers";
import { connection } from "next/server";
import { Suspense } from "react";
import { readCart } from "@/lib/storefront/shopify/cart";
import { CartProvider } from "@/lib/storefront/shopify/cart-client";
import { WeaversePage } from "@/lib/weaverse/page";
import { type SearchParams, toSearchParams } from "@/lib/weaverse/request-info";
import { loadWeaversePage, weaverseProjectId } from "@/lib/weaverse/server";
import { studioRequestParams } from "@/lib/weaverse/studio-params";
import { CartCompositionBoundary } from "./composition-boundary";
import { CartHeading, CartPlaceholder, MainCart } from "./main-cart";
import "./main-cart.css";

async function CartContent({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await connection();

  let projectId = weaverseProjectId();
  let [cart, composition] = await Promise.all([
    headers()
      .then((request) => readCart(new Headers(request)))
      .catch(() => undefined),
    projectId
      ? searchParams.then((query) =>
          loadWeaversePage({
            type: "CUSTOM",
            pathname: "/cart",
            handle: "cart",
            searchParams: studioRequestParams(toSearchParams(query)),
          }),
        )
      : null,
  ]);
  let designMode = composition?.configs?.isDesignMode === true;

  return (
    <>
      {cart === undefined && !designMode ? (
        <CartPlaceholder error />
      ) : (
        <CartProvider initialData={{ cart: cart ?? null }}>
          <MainCart designMode={designMode} />
        </CartProvider>
      )}
      {projectId && composition?.page && (
        <CartCompositionBoundary key={composition.page.id}>
          <Suspense fallback={null}>
            <div className="soundx-cart-composition">
              <WeaversePage data={composition} projectId={projectId} />
            </div>
          </Suspense>
        </CartCompositionBoundary>
      )}
    </>
  );
}

export default function CartPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <main className="main-cart-route bg-surface-light pb-10 text-text-main">
      <noscript>
        <style>{`
          /* The streamed cart and composition can sit beside the theme shell without JavaScript. */
          @layer base {
            body > div[hidden]:has(> :is([data-main-cart], [data-cart-state="error"])) {
              display: block !important;
              order: 1;
              flex: 1;
              background: var(--color-surface-light);
              padding-bottom: 2.5rem;
              &:has(~ div[hidden] > .soundx-cart-composition) { padding-bottom: 0; }
            }
            body > div[hidden]:has(> .soundx-cart-composition) {
              display: block !important;
              order: 2;
              background: var(--color-surface-light);
              padding-bottom: 2.5rem;
            }
            body:has(> div[hidden] > :is([data-main-cart], [data-cart-state="error"])) {
              & div:has(> .main-cart-route) { flex: none; }
              & .main-cart-route { padding-bottom: 0; }
              & [data-cart-state="loading"] { display: none; }
              & footer { order: 3; }
            }
          }
        `}</style>
      </noscript>
      <CartHeading />
      <Suspense fallback={<CartPlaceholder />}>
        <CartContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
