export function getVisibleGalleryImages(track: HTMLDivElement) {
  return Array.from(
    track.querySelectorAll<HTMLElement>("[data-gallery-image]"),
  ).filter((image) => image.offsetWidth > 0);
}

export function scrollToGalleryImage(track: HTMLDivElement, index: number) {
  let items = getVisibleGalleryImages(track);
  let item = items[Math.max(0, Math.min(index, items.length - 1))];
  if (!item) return;

  let left =
    track.scrollLeft +
    item.getBoundingClientRect().left -
    track.getBoundingClientRect().left;
  track.scrollTo({
    left,
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "instant"
      : "smooth",
  });
}
