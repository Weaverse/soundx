"use client";

import { useItemInstance } from "@weaverse/hydrogen/next";
import { type ReactNode, type Ref, useEffect, useState } from "react";
import { cn } from "@/lib/cn";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import {
  elementAttributes,
  type WeaverseElementProps,
} from "@/sections/weaverse-element";
import { MAP_CONTEXT } from "./context";
import type { MapAlignment, MapHeight } from "./schema";
import "./map.css";

const STUDIO_MAP_DELAY_MS = 250;

function MapFrame({
  address,
  designMode,
}: {
  address: string;
  designMode: boolean;
}) {
  let [previewAddress, setPreviewAddress] = useState("");

  useEffect(() => {
    if (!designMode) return;
    let timeout = window.setTimeout(
      () => setPreviewAddress(address),
      STUDIO_MAP_DELAY_MS,
    );
    return () => window.clearTimeout(timeout);
  }, [address, designMode]);

  let location = designMode ? previewAddress : address;
  if (!location) return null;

  return (
    <iframe
      className={cn("store-map__frame", designMode && "pointer-events-none")}
      src={`https://maps.google.com/maps?${new URLSearchParams({
        q: location,
        output: "embed",
      })}`}
      title={STATIC_CONTENT.map.iframeTitle}
      loading="lazy"
      tabIndex={designMode ? -1 : undefined}
    />
  );
}

type MapProps = WeaverseElementProps & {
  address?: string;
  height?: MapHeight;
  layout?: "overlay" | "split";
  alignment?: MapAlignment;
  children?: ReactNode;
  ref?: Ref<HTMLElement>;
};

export default function MapSection({
  address: authoredAddress,
  layout,
  height,
  alignment,
  children,
  className,
  ref,
  ...rest
}: MapProps) {
  let instance = useItemInstance();
  let designMode = instance?.weaverse.isDesignMode === true;
  let editable = designMode || instance?.weaverse.isPreviewMode === true;
  let address = authoredAddress?.trim() ?? "";
  if (!address && !editable) return null;

  // The SDK can fall back to legacy childIds when the authored list is empty.
  let savedChildren = instance?.getSnapShot().children;
  let hasChildren = !Array.isArray(savedChildren) || savedChildren.length > 0;
  let frame = address && <MapFrame address={address} designMode={designMode} />;
  let details = (
    <div className="store-map__card bg-background text-text-main rounded-md">
      <MAP_CONTEXT.Provider value={{ address, editable }}>
        {hasChildren && children}
      </MAP_CONTEXT.Provider>
      {!address && (
        <p className="store-map__guidance font-body text-body">
          {STATIC_CONTENT.map.addressGuidance}
        </p>
      )}
    </div>
  );

  return (
    <section
      {...elementAttributes(rest)}
      ref={ref}
      className={cn("store-map", className)}
      data-height={height}
      data-layout={layout === "split" ? layout : undefined}
      data-alignment={layout === "split" ? undefined : alignment}
    >
      {layout === "split" ? (
        <div className="store-map__split rounded-md bg-background">
          {details}
          {address && <div className="store-map__media">{frame}</div>}
        </div>
      ) : (
        <>
          {frame}
          {details}
        </>
      )}
    </section>
  );
}

export { schema } from "./schema";
