import { useTranslation } from "@weaverse/hydrogen/next";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { recommendationBadgeLabel } from "@/lib/storefront/recommendation-badge";

const BADGE_KEY = "productSlider.bestSeller";

export function useRecommendationBadge(enabled: boolean) {
  let { t } = useTranslation();
  let label = t(BADGE_KEY);
  return recommendationBadgeLabel(
    enabled,
    label === BADGE_KEY ? STATIC_CONTENT.productSlider.bestSeller : label,
  );
}
