import type { ReactNode } from "react";

import { ProductCard } from "@/components/ui/product-card";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { storefrontImageUrl } from "@/lib/storefront/image";
import type { formatProductCard } from "@/lib/storefront/shopify/product-card";

type CatalogGridProps = {
  products: ReturnType<typeof formatProductCard>[];
  empty: ReactNode;
  className?: string;
  renderProduct?: (product: ReturnType<typeof formatProductCard>) => ReactNode;
};

export function CatalogGrid({
  products,
  empty,
  className = "grid grid-cols-2 gap-4 lg:grid-cols-3",
  renderProduct,
}: CatalogGridProps) {
  if (products.length === 0) return empty;

  return (
    <div className={className}>
      {renderProduct
        ? products.map(renderProduct)
        : products.map((product) => (
            <ProductCard
              key={product.id}
              href={product.href}
              title={product.title}
              titleAs="h2"
              brand={product.vendor}
              price={product.formattedPrice}
              rating={product.rating}
              availabilityLabel={
                product.availableForSale
                  ? STATIC_CONTENT.collection.available
                  : STATIC_CONTENT.collection.unavailable
              }
              image={
                product.featuredImage
                  ? {
                      src: storefrontImageUrl(product.featuredImage.url, 720),
                      alt: product.featuredImage.altText || product.title,
                      unoptimized: true,
                    }
                  : null
              }
            />
          ))}
    </div>
  );
}
