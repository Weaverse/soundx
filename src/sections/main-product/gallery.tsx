"use client";

import Image from "next/image";
import { type Ref, useEffect, useRef, useState } from "react";
import { Icon } from "@/components/icon";
import { cn } from "@/lib/cn";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { storefrontImageUrl } from "@/lib/storefront/image";
import type { ProductImage } from "@/lib/storefront/shopify/product-detail";
import {
  getVisibleGalleryImages,
  scrollToGalleryImage,
} from "@/sections/gallery-track";
import { elementAttributes } from "@/sections/weaverse-element";
import { useProductLabels } from "./blocks";
import { useProductDetail } from "./context";
import { productGalleryImageUrl } from "./gallery-image";
import type { BlockProps } from "./index";

const LABELS = STATIC_CONTENT.featuredProduct;

export function MainProductGallery({ className, ref, ...rest }: BlockProps) {
  let product = useProductDetail();
  let label = useProductLabels();
  let images = product?.images;
  return (
    <div
      {...elementAttributes(rest)}
      ref={ref as Ref<HTMLDivElement>}
      className={cn("soundx-mp-gallery", className)}
    >
      {images?.length && images && product ? (
        <GalleryTrack
          key={JSON.stringify(images.map(({ url }) => url))}
          images={images}
          title={product.title}
        />
      ) : (
        product && (
          <div className="soundx-mp-image-empty">
            {label("imageUnavailable")}
          </div>
        )
      )}
    </div>
  );
}

function GalleryTrack({
  images,
  title,
}: {
  images: ProductImage[];
  title: string;
}) {
  let track = useRef<HTMLDivElement>(null);
  let thumbnailTrack = useRef<HTMLDivElement>(null);
  let dialog = useRef<HTMLDialogElement>(null);
  let opener = useRef<HTMLButtonElement>(null);
  let [first, setFirst] = useState(0);
  let [selectedThumbnail, setSelectedThumbnail] = useState<number | null>(null);
  let [bounds, setBounds] = useState({ previous: false, next: false });
  let [zoomIndex, setZoomIndex] = useState(0);
  let active = selectedThumbnail ?? first;
  let label = useProductLabels();

  useEffect(() => {
    let node = track.current;
    if (!node) return;
    function update() {
      if (!node) return;
      let left = node.getBoundingClientRect().left;
      let index = getVisibleGalleryImages(node).findIndex(
        (item) => item.getBoundingClientRect().right > left + 2,
      );
      setFirst(Math.max(0, index));
      let previous = node.scrollLeft > 2;
      let next = node.scrollWidth - node.clientWidth - node.scrollLeft > 2;
      setBounds((current) =>
        current.previous === previous && current.next === next
          ? current
          : { previous, next },
      );
    }
    function followTrack() {
      setSelectedThumbnail(null);
    }
    let observer = new ResizeObserver(update);
    observer.observe(node);
    node.addEventListener("scroll", update, { passive: true });
    node.addEventListener("pointerdown", followTrack);
    node.addEventListener("wheel", followTrack, { passive: true });
    node.addEventListener("keydown", followTrack);
    update();
    return () => {
      observer.disconnect();
      node.removeEventListener("scroll", update);
      node.removeEventListener("pointerdown", followTrack);
      node.removeEventListener("wheel", followTrack);
      node.removeEventListener("keydown", followTrack);
    };
  }, []);

  useEffect(() => {
    let thumbnails = thumbnailTrack.current;
    let thumbnail = thumbnails?.children[active];
    if (!(thumbnail instanceof HTMLElement) || !thumbnails) return;
    let area = thumbnails.getBoundingClientRect();
    let item = thumbnail.getBoundingClientRect();
    if (item.left < area.left || item.right > area.right) {
      thumbnails.scrollBy({
        left:
          item.left < area.left
            ? item.left - area.left
            : item.right - area.right,
      });
    }
  }, [active]);

  useEffect(() => {
    let node = dialog.current;
    function onKey(event: KeyboardEvent) {
      let direction =
        event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
      if (!direction) return;
      event.preventDefault();
      setZoomIndex((index) =>
        Math.max(0, Math.min(index + direction, images.length - 1)),
      );
    }
    node?.addEventListener("keydown", onKey);
    return () => node?.removeEventListener("keydown", onKey);
  }, [images.length]);

  function move(index: number, thumbnail = false) {
    let node = track.current;
    if (!node) return;
    setSelectedThumbnail(thumbnail ? index : null);
    scrollToGalleryImage(node, index);
  }

  function openZoom(index: number, button: HTMLButtonElement) {
    opener.current = button;
    setZoomIndex(index);
    dialog.current?.showModal();
  }

  let zoomImage = images[zoomIndex];
  return (
    <>
      <div className="soundx-mp-gallery-frame">
        <div className="soundx-mp-track" ref={track}>
          {images.map((image, index) => (
            <div
              key={image.url}
              data-gallery-image=""
              className="soundx-mp-image"
            >
              <button
                type="button"
                aria-label={`${label("zoom")} · ${index + 1}`}
                onClick={(event) => openZoom(index, event.currentTarget)}
              >
                <Image
                  src={productGalleryImageUrl(image.url)}
                  alt={image.altText || title}
                  fill
                  unoptimized
                  sizes="(min-width: 1400px) 648px, (min-width: 640px) 50vw, 100vw"
                  loading={index === 0 ? "eager" : "lazy"}
                  fetchPriority={index === 0 ? "high" : undefined}
                />
              </button>
            </div>
          ))}
        </div>
        {(bounds.previous || bounds.next) && (
          <>
            <button
              className="soundx-mp-arrow soundx-mp-previous"
              type="button"
              aria-label={LABELS.previous}
              disabled={!bounds.previous || active === 0}
              onClick={() => move(active - 1, true)}
            >
              <Icon name="arrow-right" size={20} className="rotate-180" />
            </button>
            <button
              className="soundx-mp-arrow soundx-mp-next"
              type="button"
              aria-label={LABELS.next}
              disabled={!bounds.next || active === images.length - 1}
              onClick={() => move(active + 1, true)}
            >
              <Icon name="arrow-right" size={20} />
            </button>
          </>
        )}
      </div>
      {images.length > 1 && (
        <div className="soundx-mp-thumbnails" ref={thumbnailTrack}>
          {images.map((image, index) => (
            <button
              type="button"
              key={image.url}
              aria-label={LABELS.image(index + 1)}
              aria-current={active === index ? "true" : undefined}
              onClick={() => move(index, true)}
            >
              <Image
                src={storefrontImageUrl(image.url, 168)}
                alt=""
                width={84}
                height={84}
                unoptimized
              />
            </button>
          ))}
        </div>
      )}
      <dialog
        ref={dialog}
        className="soundx-mp-zoom"
        aria-label={label("zoom")}
        onClose={() => opener.current?.focus({ preventScroll: true })}
      >
        <div className="soundx-mp-zoom-controls">
          <button
            type="button"
            className="soundx-mp-zoom-close"
            onClick={() => dialog.current?.close()}
          >
            {label("closeZoom")}
          </button>
          <button
            type="button"
            aria-label={LABELS.previous}
            disabled={zoomIndex === 0}
            onClick={() => setZoomIndex(zoomIndex - 1)}
          >
            <Icon name="arrow-right" className="rotate-180" />
          </button>
          <button
            type="button"
            aria-label={LABELS.next}
            disabled={zoomIndex === images.length - 1}
            onClick={() => setZoomIndex(zoomIndex + 1)}
          >
            <Icon name="arrow-right" />
          </button>
        </div>
        {zoomImage && (
          <div className="soundx-mp-zoom-image">
            <Image
              src={storefrontImageUrl(zoomImage.url, 1920)}
              alt={zoomImage.altText || title}
              fill
              unoptimized
              sizes="100vw"
            />
          </div>
        )}
      </dialog>
    </>
  );
}
