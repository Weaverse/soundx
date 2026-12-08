export function hasRecommendationBestSellerTag(tags: readonly string[]) {
  return tags.some((tag) => /^best[\s_-]*seller$/i.test(tag.trim()));
}

export function recommendationBadgeLabel(
  enabled: boolean,
  translation: string,
) {
  return enabled ? translation.trim() : "";
}

export function bestSellersFirst<T>(
  items: readonly T[],
  isBestSeller: (item: T) => boolean,
) {
  let tagged: T[] = [];
  let other: T[] = [];
  for (let item of items) {
    (isBestSeller(item) ? tagged : other).push(item);
  }
  return tagged.concat(other);
}
