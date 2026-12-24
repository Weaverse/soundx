"use client";

import { useItemInstance } from "@weaverse/hydrogen/next";
import { useRouter } from "next/navigation";
import {
  Children,
  isValidElement,
  type ReactNode,
  type Ref,
  useState,
  useTransition,
} from "react";
import { cn } from "@/lib/cn";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import {
  PRODUCT_NAVIGATION,
  PRODUCT_PURCHASE,
  useProductDetail,
} from "./context";
import {
  BREADCRUMB_SCHEMA,
  DETAILS_SCHEMA,
  GALLERY_SCHEMA,
  INFO_SCHEMA,
  PURCHASE_SCHEMA,
} from "./schema";

import "./main-product.css";

export type BlockProps = WeaverseElementProps & {
  children?: ReactNode;
  ref?: Ref<HTMLElement>;
};

// The renderer falls back to childIds for an empty array. An explicit clear
// wins while older pages with missing children still render their legacy IDs.
function useAuthoredChildren(children: ReactNode) {
  let instance = useItemInstance();
  let links = instance?.getSnapShot().children;
  return Array.isArray(links) && links.length === 0 ? null : children;
}

function useSlots(children: ReactNode, types: string[]) {
  let instance = useItemInstance();
  let authored = Children.toArray(useAuthoredChildren(children));
  return types.map((type) =>
    authored.find((child) => {
      if (!isValidElement<{ id?: string; "data-wv-type"?: string }>(child))
        return false;
      let id = child.props.id;
      return (
        (child.props["data-wv-type"] ??
          (id &&
            instance?.weaverse.itemInstances.get(id)?.getSnapShot().type)) ===
        type
      );
    }),
  );
}

export function MainProduct({ children, className, ref, ...rest }: BlockProps) {
  let [breadcrumb, gallery, details] = useSlots(children, [
    BREADCRUMB_SCHEMA.type,
    GALLERY_SCHEMA.type,
    DETAILS_SCHEMA.type,
  ]);
  return (
    <section
      {...elementAttributes(rest)}
      ref={ref}
      className={cn("soundx-main-product", className)}
    >
      {breadcrumb}
      {gallery}
      {details}
    </section>
  );
}

export function ProductDetails({
  children,
  className,
  ref,
  ...rest
}: BlockProps) {
  let [info, purchase] = useSlots(children, [
    INFO_SCHEMA.type,
    PURCHASE_SCHEMA.type,
  ]);
  let router = useRouter();
  let [pending, startTransition] = useTransition();

  return (
    <div
      {...elementAttributes(rest)}
      ref={ref as Ref<HTMLDivElement>}
      className={cn("soundx-mp-details", className)}
    >
      <PRODUCT_NAVIGATION.Provider
        value={{
          pending,
          navigate: (href) =>
            startTransition(() => router.replace(href, { scroll: false })),
        }}
      >
        {info}
        {purchase}
      </PRODUCT_NAVIGATION.Provider>
    </div>
  );
}

export function ProductInfo({ children, className, ref, ...rest }: BlockProps) {
  let authored = useAuthoredChildren(children);
  return (
    <div
      {...elementAttributes(rest)}
      ref={ref as Ref<HTMLDivElement>}
      className={cn("soundx-mp-info", className)}
    >
      {authored}
    </div>
  );
}

export function ProductPurchase({
  children,
  className,
  ref,
  ...rest
}: BlockProps) {
  let authored = useAuthoredChildren(children);
  let product = useProductDetail();
  let variant = product?.selected;
  let [selection, setSelection] = useState({
    id: variant?.id,
    quantity: "1",
  });
  let [pending, setPending] = useState(false);
  if (selection.id !== variant?.id) {
    setSelection({ id: variant?.id, quantity: "1" });
  }
  let stock = variant?.currentlyNotInStock
    ? undefined
    : variant?.quantityAvailable;

  return (
    <div
      {...elementAttributes(rest)}
      ref={ref as Ref<HTMLDivElement>}
      className={cn("soundx-mp-purchase", className)}
    >
      <PRODUCT_PURCHASE.Provider
        value={{
          quantity: selection.quantity,
          setQuantity: (quantity) =>
            setSelection({ id: variant?.id, quantity }),
          isAvailable: Boolean(
            variant?.availableForSale &&
              !product?.requiresSellingPlan &&
              !variant.requiresComponents,
          ),
          maxQuantity: stock && stock > 0 ? stock : undefined,
          pending,
          setPending,
        }}
      >
        {authored}
      </PRODUCT_PURCHASE.Provider>
    </div>
  );
}
