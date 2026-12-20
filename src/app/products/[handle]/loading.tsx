import { SearchSpinner } from "@/components/ui/search-spinner";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import "@/sections/main-product/main-product.css";

export default function ProductLoading() {
  return (
    <main className="soundx-main-product">
      <p role="status" className="soundx-mp-breadcrumb flex items-center gap-2">
        <SearchSpinner />
        {STATIC_CONTENT.mainProduct.loading}
      </p>
      <div aria-hidden="true" className="soundx-mp-gallery">
        <div className="soundx-mp-track">
          <div className="soundx-mp-image" />
          <div className="soundx-mp-image hidden sm:block" />
        </div>
        <div className="soundx-mp-thumbnails overflow-hidden!">
          {[0, 1, 2, 3].map((tile) => (
            <div
              key={tile}
              className="size-[84px] shrink-0 rounded-sm bg-surface-light"
            />
          ))}
        </div>
      </div>
      <div aria-hidden="true" className="soundx-mp-details bg-surface-subtle!">
        <div className="soundx-mp-info">
          <div className="h-4 w-24 rounded-sm bg-border-subtle" />
          <div className="h-12 w-3/4 rounded-sm bg-border-subtle" />
          <div className="h-6 w-28 rounded-sm bg-border-subtle" />
          <div className="h-4 w-full rounded-sm bg-border-subtle" />
        </div>
        <div className="soundx-mp-purchase">
          <div className="h-11 w-2/3 rounded-md bg-border-subtle" />
          <div className="h-12 w-full rounded-md bg-border-subtle" />
        </div>
      </div>
    </main>
  );
}
