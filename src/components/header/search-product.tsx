import { formatMoney, type MoneyV2 } from "@shopify/hydrogen";
import Link from "@/components/storefront-link";
import { storefrontImageUrl } from "@/lib/storefront/image";

type SearchProductProps = {
  title: string;
  href?: string;
  image?: { url: string; altText: string | null } | null;
  price?: MoneyV2 | null;
  onNavigate?: () => void;
};

export function SearchProduct({
  title,
  href,
  image,
  price,
  onNavigate,
}: SearchProductProps) {
  let content = (
    <>
      {image ? (
        // Shopify's CDN supplies the sized asset.
        // biome-ignore lint/performance/noImgElement: Shopify CDN handles sizing.
        <img
          className="search-product-image"
          src={storefrontImageUrl(image.url, 144)}
          width={72}
          height={72}
          alt={image.altText ?? ""}
        />
      ) : null}
      <div className="search-product-copy">
        <span className="line-clamp-2">{title}</span>
        {price ? (
          <span className="font-medium">
            {formatMoney(price, { locale: "en-US" }).toString()}
          </span>
        ) : null}
      </div>
    </>
  );

  return href ? (
    <Link className="search-product" href={href} onNavigate={onNavigate}>
      {content}
    </Link>
  ) : (
    <div className="search-product">{content}</div>
  );
}
