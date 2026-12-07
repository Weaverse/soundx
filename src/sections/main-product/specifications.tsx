"use client";

import type { Ref } from "react";
import { cn } from "@/lib/cn";
import { elementAttributes } from "@/sections/weaverse-element";
import { ProductDisclosure, useProductLabels } from "./blocks";
import { useProductData, useProductEditorPreview } from "./context";
import type { BlockProps } from "./index";
import { SPECIFICATIONS_DEFAULTS } from "./schema";

export function ProductSpecifications({
  className,
  introTextColor,
  label,
  openByDefault = SPECIFICATIONS_DEFAULTS.openByDefault,
  ref,
  ...rest
}: BlockProps & {
  introTextColor?: string;
  label?: string;
  openByDefault?: boolean;
}) {
  let { specifications = [], specificationsIntro } = useProductData() ?? {};
  let editorPreview = useProductEditorPreview();
  let text = useProductLabels();
  if (!specificationsIntro && !specifications.length && !editorPreview) {
    return null;
  }
  let introColor = introTextColor?.trim();

  return (
    <div
      {...elementAttributes(rest)}
      ref={ref as Ref<HTMLDivElement>}
      className={cn("soundx-mp-specifications soundx-mp-disclosure", className)}
    >
      <ProductDisclosure
        label={label?.trim() || text("specifications")}
        open={openByDefault}
      >
        {specificationsIntro && (
          <p
            className="soundx-mp-specification-intro"
            style={introColor ? { color: introColor } : undefined}
          >
            {specificationsIntro}
          </p>
        )}
        {specifications.length ? (
          <div className="soundx-mp-specification-groups">
            {specifications.map(({ id, title, items }) => (
              <table key={id} className="soundx-mp-specification-group">
                <caption>{title}</caption>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.id}>
                      <th scope="row">{item.label}</th>
                      <td>{item.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ))}
          </div>
        ) : editorPreview ? (
          <p className="soundx-mp-editor-empty">
            {text("specificationsEmpty")}
          </p>
        ) : null}
      </ProductDisclosure>
    </div>
  );
}
