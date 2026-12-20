import type { WeaverseNextComponent } from "@weaverse/hydrogen/next";

import {
  accordionButtonSchema,
  accordionDescriptionSchema,
  accordionItemSchema,
  schema as accordionSchema,
} from "@/sections/accordion/schema";
import {
  bannerSchema as adsBannerSchema,
  schema as adsSchema,
} from "@/sections/ads/schema";
import {
  articleItemSchema,
  articlesHeadingSchema,
  articlesItemSchema,
  schema as articlesSchema,
  articlesViewAllSchema,
} from "@/sections/articles/schema";
import {
  collectionBannerSchema,
  collectionHeadingSchema,
  schema as collectionSchema,
  collectionTabSchema,
  collectionViewAllSchema,
} from "@/sections/collection/schema";
import { schema as collectionDirectorySchema } from "@/sections/collection-directory/schema";
import { schema as collectionHeroSchema } from "@/sections/collection-hero/schema";
import { schema as collectionNavigationSchema } from "@/sections/collection-navigation/schema";
import {
  schema as mainCollectionSchema,
  productGridSchema as mainCollectionProductGridSchema,
  toolbarSchema as mainCollectionToolbarSchema,
} from "@/sections/main-collection/schema";
import {
  collectionItemSchema,
  collectionListEyebrowSchema,
  collectionListHeadingSchema,
  collectionListLinkSchema,
  schema as collectionListSchema,
} from "@/sections/collection-list/schema";
import {
  collectionShowcaseBannerSchema,
  collectionShowcaseSchema,
} from "@/sections/collection-showcase/schema";
import {
  comparisonHeadingSchema,
  comparisonIntroSchema,
  comparisonProductSchema,
  comparisonRowSchema,
  schema as comparisonSchema,
  legacyComparisonProductSchema,
  legacyComparisonRowSchema,
} from "@/sections/comparison/schema";
import { schema as contactCtaSchema } from "@/sections/contact-cta/schema";
import {
  contactFormHeadingSchema,
  contactFormParagraphSchema,
  schema as contactFormSchema,
  contactFormSubmitSchema,
  formFieldSchema,
} from "@/sections/contact-form/schema";
import { schema as contactPageFormSchema } from "@/sections/contact-page-form/schema";
import {
  contentGridHeadingSchema,
  contentGridItemSchema,
  contentGridLinkSchema,
  schema as contentGridSchema,
} from "@/sections/content-grid/schema";
import {
  countdownButtonSchema,
  countdownHeadingSchema,
  countdownParagraphSchema,
  schema as countdownSchema,
  countdownTimerSchema,
} from "@/sections/countdown/schema";
import { schema as customerReviewsSchema } from "@/sections/customer-reviews/schema";
import {
  brandLogoSchema,
  discoverBrandsHeadingSchema,
  schema as discoverBrandsSchema,
} from "@/sections/discover-brands/schema";
import {
  faqDescriptionSchema,
  faqHeadingSchema,
  faqItemSchema,
  schema as faqSchema,
  faqSupportSchema,
} from "@/sections/faq/schema";
import {
  FEATURED_PRODUCT_CHILD_SCHEMAS,
  schema as featuredProductSchema,
  featuredProductSpecGroupSchema,
  featuredProductSpecRowSchema,
} from "@/sections/featured-product/schema";
import {
  highlightBenefitSchema,
  highlightHeadingSchema,
  highlightLabelSchema,
  schema as highlightSchema,
  highlightTechnologySchema,
} from "@/sections/highlight/schema";
import {
  imageBannerDescriptionSchema,
  imageBannerEyebrowSchema,
  imageBannerHeadingSchema,
  imageBannerPrimarySchema,
  schema as imageBannerSchema,
  imageBannerSecondarySchema,
} from "@/sections/image-banner/schema";
import {
  imageHotspotHeadingSchema,
  imageHotspotItemSchema,
  schema as imageHotspotSchema,
} from "@/sections/image-hotspot/schema";
import {
  imageWithTextButtonSchema,
  imageWithTextHeadingSchema,
  imageWithTextImageSchema,
  imageWithTextParagraphSchema,
  schema as imageWithTextSchema,
  imageWithTextStorySchema,
  imageWithTextSubheadingSchema,
} from "@/sections/image-with-text/schema";
import {
  schema as imageWithTextSplitSchema,
  splitButtonSchema,
  splitHeadingSchema,
  splitImageSchema,
  splitParagraphSchema,
  splitSubheadingSchema,
} from "@/sections/image-with-text-split/schema";
import {
  instaFollowSchema,
  instaHeadingSchema,
  instaItemSchema,
  schema as instaSchema,
} from "@/sections/insta/schema";
import { schema as mainArticleSchema } from "@/sections/main-article/schema";
import { schema as mainBlogSchema } from "@/sections/main-blog/schema";
import { MAIN_PRODUCT_SCHEMAS } from "@/sections/main-product/schema";
import {
  mapAddressSchema,
  mapDirectionsSchema,
  mapHeadingSchema,
  mapOpeningHoursSchema,
  schema as mapSchema,
} from "@/sections/map/schema";
import {
  newsletterFormSchema,
  newsletterHeadingSchema,
  newsletterIntroLabelSchema,
  schema as newsletterSchema,
} from "@/sections/newsletter/schema";
import { schema as pageHeadingSchema } from "@/sections/page-heading/schema";
import { PRODUCT_DEMO_SCHEMAS } from "@/sections/product-demo/schema";
import {
  productSliderBannerSchema,
  productSliderEyebrowSchema,
  productSliderHeadingSchema,
  productSliderProductSchema,
  schema as productSliderSchema,
} from "@/sections/product-slider/schema";
import {
  promotionsTileSchema,
  schema as promotionsTilesSchema,
} from "@/sections/promotions-tiles/schema";
import {
  richTextHeadingSchema,
  richTextParagraphSchema,
  schema as richTextSchema,
} from "@/sections/rich-text/schema";
import {
  scrollingTextIconItemSchema,
  scrollingTextPhraseSchema,
  schema as scrollingTextSchema,
} from "@/sections/scrolling-text/schema";
import {
  slideshowButtonSchema,
  slideshowDescriptionSchema,
  slideshowEyebrowSchema,
  slideshowHeadingSchema,
  schema as slideshowSchema,
  slideshowSlideSchema,
} from "@/sections/slideshow/schema";
import {
  testimonialsHeadingSchema,
  testimonialsItemSchema,
  schema as testimonialsSchema,
} from "@/sections/testimonials/schema";
import { schema as textBlockSchema } from "@/sections/text-block/schema";
import { topCollectionSchema } from "@/sections/top-collection/schema";
import {
  videoButtonSchema,
  videoContentSchema,
  videoHeadingSchema,
  videoParagraphSchema,
  videoSubheadingSchema,
} from "@/sections/video/block-schemas";
import { schema as videoSchema } from "@/sections/video/schema";
import { schema as mainSchema } from "./main-schema";

export const SECTION_SCHEMAS: WeaverseNextComponent["schema"][] = [
  mainSchema,
  ...MAIN_PRODUCT_SCHEMAS,
  customerReviewsSchema,
  ...PRODUCT_DEMO_SCHEMAS,
  topCollectionSchema,
  textBlockSchema,
  collectionDirectorySchema,
  collectionHeroSchema,
  collectionNavigationSchema,
  mainArticleSchema,
  mainBlogSchema,
  mainCollectionSchema,
  mainCollectionToolbarSchema,
  mainCollectionProductGridSchema,
  adsSchema,
  adsBannerSchema,
  testimonialsSchema,
  testimonialsHeadingSchema,
  testimonialsItemSchema,
  richTextSchema,
  newsletterSchema,
  newsletterIntroLabelSchema,
  newsletterHeadingSchema,
  newsletterFormSchema,
  richTextHeadingSchema,
  richTextParagraphSchema,
  imageBannerSchema,
  imageBannerEyebrowSchema,
  imageBannerHeadingSchema,
  imageBannerDescriptionSchema,
  imageBannerPrimarySchema,
  imageBannerSecondarySchema,
  discoverBrandsSchema,
  discoverBrandsHeadingSchema,
  brandLogoSchema,
  collectionListSchema,
  collectionListHeadingSchema,
  collectionListLinkSchema,
  collectionListEyebrowSchema,
  collectionItemSchema,
  collectionSchema,
  collectionHeadingSchema,
  collectionViewAllSchema,
  collectionBannerSchema,
  collectionTabSchema,
  videoSchema,
  videoContentSchema,
  videoSubheadingSchema,
  videoHeadingSchema,
  videoParagraphSchema,
  videoButtonSchema,
  comparisonSchema,
  comparisonHeadingSchema,
  comparisonIntroSchema,
  comparisonProductSchema,
  comparisonRowSchema,
  legacyComparisonProductSchema,
  legacyComparisonRowSchema,
  contactCtaSchema,
  contactFormSchema,
  contactFormHeadingSchema,
  contactFormParagraphSchema,
  formFieldSchema,
  contactFormSubmitSchema,
  contactPageFormSchema,
  contentGridSchema,
  contentGridHeadingSchema,
  contentGridLinkSchema,
  contentGridItemSchema,
  imageHotspotSchema,
  imageHotspotHeadingSchema,
  imageHotspotItemSchema,
  imageWithTextSchema,
  imageWithTextStorySchema,
  imageWithTextImageSchema,
  imageWithTextSubheadingSchema,
  imageWithTextHeadingSchema,
  imageWithTextParagraphSchema,
  imageWithTextButtonSchema,
  imageWithTextSplitSchema,
  splitSubheadingSchema,
  splitHeadingSchema,
  splitParagraphSchema,
  splitButtonSchema,
  splitImageSchema,
  accordionSchema,
  accordionItemSchema,
  accordionDescriptionSchema,
  accordionButtonSchema,
  countdownSchema,
  countdownHeadingSchema,
  countdownTimerSchema,
  countdownParagraphSchema,
  countdownButtonSchema,
  articlesSchema,
  articleItemSchema,
  articlesHeadingSchema,
  articlesViewAllSchema,
  articlesItemSchema,
  highlightSchema,
  highlightHeadingSchema,
  highlightLabelSchema,
  highlightTechnologySchema,
  highlightBenefitSchema,
  slideshowSchema,
  slideshowSlideSchema,
  slideshowEyebrowSchema,
  slideshowHeadingSchema,
  slideshowDescriptionSchema,
  slideshowButtonSchema,
  featuredProductSchema,
  ...Object.values(FEATURED_PRODUCT_CHILD_SCHEMAS).flat(),
  featuredProductSpecGroupSchema,
  featuredProductSpecRowSchema,
  collectionShowcaseSchema,
  collectionShowcaseBannerSchema,
  productSliderSchema,
  productSliderBannerSchema,
  productSliderEyebrowSchema,
  productSliderHeadingSchema,
  productSliderProductSchema,
  promotionsTilesSchema,
  promotionsTileSchema,
  instaSchema,
  instaHeadingSchema,
  instaFollowSchema,
  instaItemSchema,
  pageHeadingSchema,
  mapSchema,
  mapHeadingSchema,
  mapAddressSchema,
  mapOpeningHoursSchema,
  mapDirectionsSchema,
  scrollingTextSchema,
  scrollingTextPhraseSchema,
  scrollingTextIconItemSchema,
  faqSchema,
  faqHeadingSchema,
  faqDescriptionSchema,
  faqSupportSchema,
  faqItemSchema,
];
