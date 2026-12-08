"use client";

import Image from "next/image";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { storefrontImageUrl } from "@/lib/storefront/image";

import {
  getVisibleGalleryImages,
  scrollToGalleryImage,
} from "@/sections/gallery-track";

type GalleryImage = { url: string; altText?: string | null };

export function ProductGallery({
  images,
  fallbackImages,
  children,
  animate,
}: {
  images?: GalleryImage[];
  fallbackImages?: GalleryImage[];
  children?: ReactNode;
  animate?: boolean;
}) {
  let track = useRef<HTMLDivElement>(null);
  let [firstVisible, setFirstVisible] = useState(0);
  let [selectedThumbnail, setSelectedThumbnail] = useState<number | null>(null);
  let [bounds, setBounds] = useState({ previous: false, next: false });

  useEffect(() => {
    let node = track.current;
    if (!node) return;
    function update() {
      if (!node) return;
      let previous = node.scrollLeft > 2;
      let next = node.scrollWidth - node.clientWidth - node.scrollLeft > 2;
      let left = node.getBoundingClientRect().left;
      let index = getVisibleGalleryImages(node).findIndex(
        (item) => item.getBoundingClientRect().right > left + 2,
      );
      setFirstVisible(Math.max(0, index));
      setBounds((current) =>
        current.previous === previous && current.next === next
          ? current
          : { previous, next },
      );
    }
    let resize = new ResizeObserver(update);
    resize.observe(node);
    let mutation = new MutationObserver(update);
    mutation.observe(node, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["hidden", "data-gallery-image"],
    });
    function clearThumbnailSelection() {
      setSelectedThumbnail(null);
    }

    node.addEventListener("scroll", update, { passive: true });
    node.addEventListener("pointerdown", clearThumbnailSelection);
    node.addEventListener("wheel", clearThumbnailSelection, { passive: true });
    node.addEventListener("keydown", clearThumbnailSelection);
    update();
    return () => {
      node.removeEventListener("scroll", update);
      node.removeEventListener("pointerdown", clearThumbnailSelection);
      node.removeEventListener("wheel", clearThumbnailSelection);
      node.removeEventListener("keydown", clearThumbnailSelection);
      resize.disconnect();
      mutation.disconnect();
    };
  }, []);

  function move(index: number) {
    let node = track.current;
    if (!node) return;
    scrollToGalleryImage(node, index);
  }

  return (
    <div
      className="soundx-featured-gallery"
      data-gallery-enter={animate || undefined}
    >
      <div className="soundx-featured-gallery-frame">
        <div className="soundx-featured-track" ref={track}>
          {(images ?? fallbackImages)?.map((image) => (
            <div
              key={image.url}
              data-gallery-image=""
              data-gallery-fallback={fallbackImages ? "" : undefined}
              className="soundx-featured-media"
            >
              <Image
                src={storefrontImageUrl(image.url, 960)}
                alt={image.altText || ""}
                fill
                unoptimized
                sizes="(min-width: 1024px) 50vw, 100vw"
              />
            </div>
          ))}
          {children}
        </div>
        <button
          type="button"
          className="soundx-featured-arrow"
          hidden={!bounds.previous}
          aria-label={STATIC_CONTENT.featuredProduct.previous}
          onClick={() => {
            setSelectedThumbnail(null);
            move(firstVisible - 1);
          }}
        >
          <Image
            src="/icons/articles-arrow-left.svg"
            width={20}
            height={20}
            alt=""
          />
        </button>
        <button
          type="button"
          className="soundx-featured-arrow soundx-featured-next"
          hidden={!bounds.next}
          aria-label={STATIC_CONTENT.featuredProduct.next}
          onClick={() => {
            setSelectedThumbnail(null);
            move(firstVisible + 1);
          }}
        >
          <Image
            src="/icons/articles-arrow-left.svg"
            width={20}
            height={20}
            alt=""
            className="rotate-180"
          />
        </button>
      </div>
      {images && images.length > 1 && (
        <div className="soundx-featured-thumbnails">
          {images.map((image, index) => (
            <button
              key={image.url}
              type="button"
              aria-current={
                index === (selectedThumbnail ?? firstVisible)
                  ? "true"
                  : undefined
              }
              aria-label={STATIC_CONTENT.featuredProduct.image(index + 1)}
              onClick={() => {
                setSelectedThumbnail(index);
                move(index);
              }}
            >
              <Image
                src={storefrontImageUrl(image.url, 144)}
                alt=""
                width={80}
                height={80}
                unoptimized
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
