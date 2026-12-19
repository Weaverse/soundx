import Link from "@/components/storefront-link";
import type { ComponentProps } from "react";

import type { CollectionDirectoryTile } from "@/lib/storefront/collection-directory";

import "./collection-tile.css";

const SHOPIFY_IMAGE_HOSTS = ["cdn.shopify.com", "mock.shop"];
const IMAGE_SIZE = 160;

function getImageSources(src: string) {
  let url: URL;
  try {
    url = new URL(src);
  } catch {
    return { src };
  }

  if (
    url.protocol !== "https:" ||
    !SHOPIFY_IMAGE_HOSTS.some(
      (host) => url.hostname === host || url.hostname.endsWith(`.${host}`),
    )
  ) {
    return { src };
  }

  url.searchParams.set("crop", "center");

  function sourceAtDensity(density: number) {
    let size = String(IMAGE_SIZE * density);
    url.searchParams.set("width", size);
    url.searchParams.set("height", size);
    return url.href;
  }

  let oneX = sourceAtDensity(1);
  return {
    src: oneX,
    srcSet: `${oneX} 1x, ${sourceAtDensity(2)} 2x, ${sourceAtDensity(3)} 3x`,
  };
}

type CollectionTileProps = Pick<
  CollectionDirectoryTile,
  "handle" | "title" | "image"
> &
  Pick<ComponentProps<typeof Link>, "aria-current">;

export function CollectionTile({
  handle,
  title,
  image,
  "aria-current": ariaCurrent,
}: CollectionTileProps) {
  let altText = image?.altText;
  let alt = altText && altText !== title.trim() ? altText : "";

  return (
    <Link
      className="soundx-collection-tile text-ui-base-medium text-text-main"
      href={`/collections/${encodeURIComponent(handle)}`}
      aria-current={ariaCurrent}
    >
      <span
        className="soundx-collection-tile__media bg-surface-subtle"
        aria-hidden={image ? undefined : true}
      >
        {image && (
          <span className="soundx-collection-tile__image-layer">
            {/* biome-ignore lint/performance/noImgElement: Shopify serves the sized CDN candidates directly. */}
            <img
              {...getImageSources(image.url)}
              alt={alt}
              className="soundx-collection-tile__image"
              decoding="async"
              height={IMAGE_SIZE}
              loading="lazy"
              width={IMAGE_SIZE}
            />
          </span>
        )}
      </span>
      <span className="soundx-collection-tile__title">{title}</span>
    </Link>
  );
}
