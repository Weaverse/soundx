import Link from "@/components/storefront-link";
import type { ReactNode } from "react";
import { ProductRating } from "@/components/ui/product-card";
import {
  FEATURED_PRODUCT_HREF,
  FeaturedProductSpecGroup,
  FeaturedProductSpecRow,
} from "./blocks";
import type { loadFeaturedProduct } from "./loader";
import { ProductGallery } from "./product-gallery";
import { FEATURED_SPECIFICATION_IMAGE } from "./schema";

type SpecificationsData = Extract<
  Awaited<ReturnType<typeof loadFeaturedProduct>>,
  { layout: "specifications" }
>;

export function FeaturedProductSpecifications({
  product,
  heading,
  description,
  shopNow,
  note,
  images,
}: {
  product?: SpecificationsData;
  heading?: ReactNode;
  description?: ReactNode;
  shopNow?: ReactNode;
  note?: ReactNode;
  images?: ReactNode;
}) {
  return (
    <>
      {(heading || description) && (
        <header className="soundx-featured-header">
          {heading}
          {description}
        </header>
      )}
      <div className="soundx-featured-specs">
        <div>
          <ProductGallery
            key={product?.id}
            fallbackImages={product?.images ?? [FEATURED_SPECIFICATION_IMAGE]}
          >
            {images}
          </ProductGallery>
          {(product || shopNow) && (
            <div className="soundx-featured-summary">
              {product && (
                <div>
                  {product.title && (
                    <h3>
                      <Link href={product.href}>{product.title}</Link>
                    </h3>
                  )}
                  {product.rating && <ProductRating {...product.rating} />}
                  <p>{product.formattedPrice}</p>
                </div>
              )}
              <FEATURED_PRODUCT_HREF.Provider value={product?.href}>
                {shopNow}
              </FEATURED_PRODUCT_HREF.Provider>
            </div>
          )}
        </div>
        <div className="soundx-featured-groups">
          {product?.specifications.map((group) => (
            <FeaturedProductSpecGroup key={group.id} heading={group.title}>
              {group.items.map((item) => (
                <FeaturedProductSpecRow
                  key={item.id}
                  label={item.label}
                  value={item.value}
                />
              ))}
            </FeaturedProductSpecGroup>
          ))}
          {note}
        </div>
      </div>
    </>
  );
}
