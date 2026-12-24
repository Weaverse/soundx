"use client";

import type { WeaverseNextComponent } from "@weaverse/hydrogen/next";

import * as Accordion from "@/sections/accordion";
import * as AccordionItem from "@/sections/accordion/accordion-item";
import {
  AccordionButton,
  AccordionDescription,
} from "@/sections/accordion/blocks";
import {
  accordionButtonSchema,
  accordionDescriptionSchema,
} from "@/sections/accordion/schema";
import * as Ads from "@/sections/ads";
import * as AdsBanner from "@/sections/ads/banner";
import * as Articles from "@/sections/articles";
import * as ArticleItem from "@/sections/articles/article-item";
import { ArticlesHeading, ArticlesViewAll } from "@/sections/articles/blocks";
import {
  articlesHeadingSchema,
  articlesItemSchema,
  articlesViewAllSchema,
} from "@/sections/articles/schema";
import * as Collection from "@/sections/collection";
import {
  CollectionBanner,
  CollectionHeading,
  CollectionViewAll,
} from "@/sections/collection/blocks";
import * as CollectionTab from "@/sections/collection/collection-tab";
import {
  collectionBannerSchema,
  collectionHeadingSchema,
  collectionViewAllSchema,
} from "@/sections/collection/schema";
import * as CollectionDirectory from "@/sections/collection-directory";
import * as CollectionHero from "@/sections/collection-hero";
import * as CollectionNavigation from "@/sections/collection-navigation";
import * as MainArticle from "@/sections/main-article";
import * as MainBlog from "@/sections/main-blog";
import * as MainCollection from "@/sections/main-collection";
import * as MainCollectionProductGrid from "@/sections/main-collection/product-grid";
import * as MainCollectionToolbar from "@/sections/main-collection/toolbar";
import * as CollectionList from "@/sections/collection-list";
import {
  CollectionListEyebrow,
  CollectionListHeading,
  CollectionListLink,
} from "@/sections/collection-list/blocks";
import * as CollectionItem from "@/sections/collection-list/collection-item";
import {
  collectionListEyebrowSchema,
  collectionListHeadingSchema,
  collectionListLinkSchema,
} from "@/sections/collection-list/schema";
import CollectionShowcase from "@/sections/collection-showcase";
import {
  collectionShowcaseBannerSchema,
  collectionShowcaseSchema,
} from "@/sections/collection-showcase/schema";
import * as Comparison from "@/sections/comparison";
import {
  ComparisonIntro,
  ComparisonSectionHeading,
} from "@/sections/comparison/blocks";
import * as ComparisonProduct from "@/sections/comparison/comparison-product";
import * as ComparisonRow from "@/sections/comparison/comparison-row";
import {
  comparisonHeadingSchema,
  comparisonIntroSchema,
  legacyComparisonProductSchema,
  legacyComparisonRowSchema,
} from "@/sections/comparison/schema";
import * as ContactCta from "@/sections/contact-cta";
import * as ContactForm from "@/sections/contact-form";
import {
  ContactFormHeading,
  ContactFormParagraph,
  ContactFormSubmit,
} from "@/sections/contact-form/blocks";
import * as FormField from "@/sections/contact-form/form-field";
import {
  contactFormHeadingSchema,
  contactFormParagraphSchema,
  contactFormSubmitSchema,
} from "@/sections/contact-form/schema";
import * as ContactPageForm from "@/sections/contact-page-form";
import * as ContentGrid from "@/sections/content-grid";
import * as ContentGridItem from "@/sections/content-grid/content-grid-item";
import {
  contentGridHeadingSchema,
  contentGridLinkSchema,
} from "@/sections/content-grid/schema";
import * as Countdown from "@/sections/countdown";
import {
  CountdownButton,
  CountdownHeading,
  CountdownParagraph,
  CountdownTimer,
} from "@/sections/countdown/blocks";
import {
  countdownButtonSchema,
  countdownHeadingSchema,
  countdownParagraphSchema,
  countdownTimerSchema,
} from "@/sections/countdown/schema";
import * as CustomerReviews from "@/sections/customer-reviews";
import * as DiscoverBrands from "@/sections/discover-brands";
import * as BrandLogo from "@/sections/discover-brands/brand-logo";
import { discoverBrandsHeadingSchema } from "@/sections/discover-brands/schema";
import * as Faq from "@/sections/faq";
import {
  FaqDescription,
  FaqHeading,
  FaqItem,
  FaqSupport,
} from "@/sections/faq/blocks";
import {
  faqDescriptionSchema,
  faqHeadingSchema,
  faqItemSchema,
  faqSupportSchema,
} from "@/sections/faq/schema";
import * as FeaturedProduct from "@/sections/featured-product";
import {
  FeaturedProductDescription,
  FeaturedProductHeading,
  FeaturedProductImage,
  FeaturedProductNote,
  FeaturedProductShipping,
  FeaturedProductShopNow,
  FeaturedProductSpecGroup,
  FeaturedProductSpecRow,
} from "@/sections/featured-product/blocks";
import {
  FEATURED_PRODUCT_CHILD_SCHEMAS,
  featuredProductSpecGroupSchema,
  featuredProductSpecRowSchema,
} from "@/sections/featured-product/schema";
import * as Highlight from "@/sections/highlight";
import { HighlightHeading, HighlightLabel } from "@/sections/highlight/blocks";
import * as HighlightBenefit from "@/sections/highlight/highlight-benefit";
import * as HighlightTechnology from "@/sections/highlight/highlight-technology";
import {
  highlightHeadingSchema,
  highlightLabelSchema,
} from "@/sections/highlight/schema";
import * as ImageBanner from "@/sections/image-banner";
import {
  imageBannerDescriptionSchema,
  imageBannerEyebrowSchema,
  imageBannerHeadingSchema,
  imageBannerPrimarySchema,
  imageBannerSecondarySchema,
} from "@/sections/image-banner/schema";
import * as ImageHotspot from "@/sections/image-hotspot";
import * as ImageHotspotHeading from "@/sections/image-hotspot/heading";
import * as ImageHotspotItem from "@/sections/image-hotspot/image-hotspot-item";
import * as ImageWithText from "@/sections/image-with-text";
import {
  imageWithTextButtonSchema,
  imageWithTextHeadingSchema,
  imageWithTextImageSchema,
  imageWithTextParagraphSchema,
  imageWithTextStorySchema,
  imageWithTextSubheadingSchema,
} from "@/sections/image-with-text/schema";
import * as ImageWithTextSplit from "@/sections/image-with-text-split";
import {
  splitButtonSchema,
  splitHeadingSchema,
  splitImageSchema,
  splitParagraphSchema,
  splitSubheadingSchema,
} from "@/sections/image-with-text-split/schema";
import * as Insta from "@/sections/insta";
import { InstaFollow, InstaHeading, InstaItem } from "@/sections/insta/blocks";
import {
  instaFollowSchema,
  instaHeadingSchema,
  instaItemSchema,
} from "@/sections/insta/schema";
import {
  MainProduct,
  ProductDetails,
  ProductInfo,
  ProductPurchase,
} from "@/sections/main-product";
import { ProductAddToBag } from "@/sections/main-product/add-to-bag";
import {
  ProductAvailability,
  ProductBreadcrumb,
  ProductDescription,
  ProductOptions,
  ProductPrice,
  ProductShipping,
  ProductSummary,
  ProductTitle,
} from "@/sections/main-product/blocks";
import { MainProductGallery } from "@/sections/main-product/gallery";
import {
  ADD_TO_BAG_SCHEMA,
  AVAILABILITY_SCHEMA,
  BREADCRUMB_SCHEMA,
  DESCRIPTION_SCHEMA,
  DETAILS_SCHEMA,
  GALLERY_SCHEMA,
  INFO_SCHEMA,
  MAIN_PRODUCT_SCHEMA,
  OPTIONS_SCHEMA,
  PRICE_SCHEMA,
  PURCHASE_SCHEMA,
  SHIPPING_SCHEMA,
  SHOP_PAY_SCHEMA,
  SIMILAR_PRODUCTS_SCHEMA,
  SPECIFICATIONS_SCHEMA,
  SUMMARY_SCHEMA,
  TITLE_SCHEMA,
} from "@/sections/main-product/schema";
import { ProductShopPay } from "@/sections/main-product/shop-pay";
import { ProductSimilarProducts } from "@/sections/main-product/similar-products";
import { ProductSpecifications } from "@/sections/main-product/specifications";
import {
  DemoEditorialRow,
  DemoFeatures,
  DemoHero,
  DemoLifestyle,
  DemoSpecItem,
  DemoSpecsStrip,
  ProductDemoSection,
} from "@/sections/product-demo";
import {
  DEMO_FEATURES_SCHEMA,
  DEMO_HERO_SCHEMA,
  DEMO_LIFESTYLE_SCHEMA,
  DEMO_ROW_SCHEMA,
  DEMO_SPEC_ITEM_SCHEMA,
  DEMO_SPECS_STRIP_SCHEMA,
  PRODUCT_DEMO_SCHEMA,
} from "@/sections/product-demo/schema";
import * as PageHeading from "@/sections/page-heading";
import * as StoreMap from "@/sections/map";
import {
  MapAddress,
  MapDirections,
  MapHeading,
  MapOpeningHours,
} from "@/sections/map/blocks";
import {
  mapAddressSchema,
  mapDirectionsSchema,
  mapHeadingSchema,
  mapOpeningHoursSchema,
} from "@/sections/map/schema";
import * as Newsletter from "@/sections/newsletter";
import {
  NewsletterForm,
  NewsletterHeading,
  NewsletterIntroLabel,
} from "@/sections/newsletter/blocks";
import {
  newsletterFormSchema,
  newsletterHeadingSchema,
  newsletterIntroLabelSchema,
} from "@/sections/newsletter/schema";
import * as ProductSlider from "@/sections/product-slider";
import {
  ProductSliderBanner,
  ProductSliderEyebrow,
  ProductSliderHeading,
} from "@/sections/product-slider/banner";
import { ProductSliderProduct } from "@/sections/product-slider/product";
import {
  productSliderBannerSchema,
  productSliderEyebrowSchema,
  productSliderHeadingSchema,
  productSliderProductSchema,
} from "@/sections/product-slider/schema";
import * as PromotionsTiles from "@/sections/promotions-tiles";
import { promotionsTileSchema } from "@/sections/promotions-tiles/schema";
import * as RichText from "@/sections/rich-text";
import {
  RichTextHeading,
  RichTextParagraph,
} from "@/sections/rich-text/blocks";
import {
  richTextHeadingSchema,
  richTextParagraphSchema,
} from "@/sections/rich-text/schema";
import * as ScrollingText from "@/sections/scrolling-text";
import {
  ScrollingTextIconItem,
  ScrollingTextPhrase,
} from "@/sections/scrolling-text/blocks";
import {
  scrollingTextIconItemSchema,
  scrollingTextPhraseSchema,
} from "@/sections/scrolling-text/schema";
import * as Slideshow from "@/sections/slideshow";
import {
  SlideshowButton,
  SlideshowDescription,
  SlideshowEyebrow,
  SlideshowHeading,
} from "@/sections/slideshow/blocks";
import {
  slideshowButtonSchema,
  slideshowDescriptionSchema,
  slideshowEyebrowSchema,
  slideshowHeadingSchema,
} from "@/sections/slideshow/schema";
import * as SlideshowSlide from "@/sections/slideshow/slideshow-slide";
import * as Testimonials from "@/sections/testimonials";
import {
  TestimonialsHeading,
  TestimonialsItem,
} from "@/sections/testimonials/blocks";
import {
  testimonialsHeadingSchema,
  testimonialsItemSchema,
} from "@/sections/testimonials/schema";
import * as TextBlock from "@/sections/text-block";
import TopCollection from "@/sections/top-collection";
import { topCollectionSchema } from "@/sections/top-collection/schema";
import * as Video from "@/sections/video";
import {
  videoButtonSchema,
  videoContentSchema,
  videoHeadingSchema,
  videoParagraphSchema,
  videoSubheadingSchema,
} from "@/sections/video/block-schemas";
import {
  VideoButton,
  VideoContent,
  VideoHeading,
  VideoParagraph,
  VideoSubheading,
} from "@/sections/video/blocks";
import * as Main from "./main";

function entry(module: {
  default: unknown;
  schema: WeaverseNextComponent["schema"];
}): WeaverseNextComponent {
  return {
    default: module.default as WeaverseNextComponent["default"],
    schema: module.schema,
  };
}

export const WEAVERSE_COMPONENTS: WeaverseNextComponent[] = [
  entry(Main),
  entry({ default: MainProduct, schema: MAIN_PRODUCT_SCHEMA }),
  entry({ default: ProductBreadcrumb, schema: BREADCRUMB_SCHEMA }),
  entry({ default: MainProductGallery, schema: GALLERY_SCHEMA }),
  entry({ default: ProductDetails, schema: DETAILS_SCHEMA }),
  entry({ default: ProductInfo, schema: INFO_SCHEMA }),
  entry({ default: ProductPurchase, schema: PURCHASE_SCHEMA }),
  entry({ default: ProductTitle, schema: TITLE_SCHEMA }),
  entry({ default: ProductPrice, schema: PRICE_SCHEMA }),
  entry({ default: ProductSummary, schema: SUMMARY_SCHEMA }),
  entry({ default: ProductAvailability, schema: AVAILABILITY_SCHEMA }),
  entry({ default: ProductSpecifications, schema: SPECIFICATIONS_SCHEMA }),
  entry({ default: ProductDescription, schema: DESCRIPTION_SCHEMA }),
  entry({ default: ProductOptions, schema: OPTIONS_SCHEMA }),
  entry({ default: ProductAddToBag, schema: ADD_TO_BAG_SCHEMA }),
  entry({ default: ProductShopPay, schema: SHOP_PAY_SCHEMA }),
  entry({ default: ProductShipping, schema: SHIPPING_SCHEMA }),
  entry({ default: ProductSimilarProducts, schema: SIMILAR_PRODUCTS_SCHEMA }),
  entry(CustomerReviews),
  entry({ default: ProductDemoSection, schema: PRODUCT_DEMO_SCHEMA }),
  entry({ default: TopCollection, schema: topCollectionSchema }),
  entry({ default: DemoHero, schema: DEMO_HERO_SCHEMA }),
  entry({ default: DemoEditorialRow, schema: DEMO_ROW_SCHEMA }),
  entry({ default: DemoSpecsStrip, schema: DEMO_SPECS_STRIP_SCHEMA }),
  entry({ default: DemoSpecItem, schema: DEMO_SPEC_ITEM_SCHEMA }),
  entry({ default: DemoFeatures, schema: DEMO_FEATURES_SCHEMA }),
  entry({ default: DemoLifestyle, schema: DEMO_LIFESTYLE_SCHEMA }),
  entry(TextBlock),
  entry(CollectionDirectory),
  entry(CollectionHero),
  entry(CollectionNavigation),
  entry(MainArticle),
  entry(MainBlog),
  entry(MainCollection),
  entry(MainCollectionToolbar),
  entry(MainCollectionProductGrid),
  entry(Ads),
  entry(AdsBanner),
  entry(Testimonials),
  entry({ default: TestimonialsHeading, schema: testimonialsHeadingSchema }),
  entry({ default: TestimonialsItem, schema: testimonialsItemSchema }),
  entry(RichText),
  entry(Newsletter),
  entry({ default: NewsletterIntroLabel, schema: newsletterIntroLabelSchema }),
  entry({ default: NewsletterHeading, schema: newsletterHeadingSchema }),
  entry({ default: NewsletterForm, schema: newsletterFormSchema }),
  entry({ default: RichTextHeading, schema: richTextHeadingSchema }),
  entry({ default: RichTextParagraph, schema: richTextParagraphSchema }),
  entry(ImageBanner),
  entry({
    default: ImageBanner.ImageBannerEyebrow,
    schema: imageBannerEyebrowSchema,
  }),
  entry({
    default: ImageBanner.ImageBannerHeading,
    schema: imageBannerHeadingSchema,
  }),
  entry({
    default: ImageBanner.ImageBannerDescription,
    schema: imageBannerDescriptionSchema,
  }),
  entry({
    default: ImageBanner.ImageBannerPrimary,
    schema: imageBannerPrimarySchema,
  }),
  entry({
    default: ImageBanner.ImageBannerSecondary,
    schema: imageBannerSecondarySchema,
  }),
  entry(DiscoverBrands),
  entry({
    default: DiscoverBrands.DiscoverBrandsHeading,
    schema: discoverBrandsHeadingSchema,
  }),
  entry(BrandLogo),
  entry(CollectionList),
  entry({
    default: CollectionListHeading,
    schema: collectionListHeadingSchema,
  }),
  entry({ default: CollectionListLink, schema: collectionListLinkSchema }),
  entry({
    default: CollectionListEyebrow,
    schema: collectionListEyebrowSchema,
  }),
  entry(CollectionItem),
  entry(Collection),
  entry({ default: CollectionHeading, schema: collectionHeadingSchema }),
  entry({ default: CollectionViewAll, schema: collectionViewAllSchema }),
  entry({ default: CollectionBanner, schema: collectionBannerSchema }),
  entry(CollectionTab),
  entry(Video),
  entry({ default: VideoContent, schema: videoContentSchema }),
  entry({ default: VideoSubheading, schema: videoSubheadingSchema }),
  entry({ default: VideoHeading, schema: videoHeadingSchema }),
  entry({ default: VideoParagraph, schema: videoParagraphSchema }),
  entry({ default: VideoButton, schema: videoButtonSchema }),
  entry(Comparison),
  entry({ default: ComparisonSectionHeading, schema: comparisonHeadingSchema }),
  entry({ default: ComparisonIntro, schema: comparisonIntroSchema }),
  entry(ComparisonProduct),
  entry(ComparisonRow),
  entry({
    default: ComparisonProduct.default,
    schema: legacyComparisonProductSchema,
  }),
  entry({ default: ComparisonRow.default, schema: legacyComparisonRowSchema }),
  entry(ContactCta),
  entry(ContactForm),
  entry({ default: ContactFormHeading, schema: contactFormHeadingSchema }),
  entry({ default: ContactFormParagraph, schema: contactFormParagraphSchema }),
  entry(FormField),
  entry({ default: ContactFormSubmit, schema: contactFormSubmitSchema }),
  entry(ContactPageForm),
  entry(ContentGrid),
  entry({
    default: ContentGrid.ContentGridHeading,
    schema: contentGridHeadingSchema,
  }),
  entry({
    default: ContentGrid.ContentGridLink,
    schema: contentGridLinkSchema,
  }),
  entry(ContentGridItem),
  entry(ImageHotspot),
  entry(ImageHotspotHeading),
  entry(ImageHotspotItem),
  entry(ImageWithText),
  entry({
    default: ImageWithText.ImageWithTextStory,
    schema: imageWithTextStorySchema,
  }),
  entry({
    default: ImageWithText.ImageWithTextImage,
    schema: imageWithTextImageSchema,
  }),
  entry({
    default: ImageWithText.ImageWithTextSubheading,
    schema: imageWithTextSubheadingSchema,
  }),
  entry({
    default: ImageWithText.ImageWithTextHeading,
    schema: imageWithTextHeadingSchema,
  }),
  entry({
    default: ImageWithText.ImageWithTextParagraph,
    schema: imageWithTextParagraphSchema,
  }),
  entry({
    default: ImageWithText.ImageWithTextButton,
    schema: imageWithTextButtonSchema,
  }),
  entry(ImageWithTextSplit),
  entry({
    default: ImageWithTextSplit.SplitSubheading,
    schema: splitSubheadingSchema,
  }),
  entry({
    default: ImageWithTextSplit.SplitHeading,
    schema: splitHeadingSchema,
  }),
  entry({
    default: ImageWithTextSplit.SplitParagraph,
    schema: splitParagraphSchema,
  }),
  entry({
    default: ImageWithTextSplit.SplitButton,
    schema: splitButtonSchema,
  }),
  entry({
    default: ImageWithTextSplit.SplitImage,
    schema: splitImageSchema,
  }),
  entry(Accordion),
  entry(AccordionItem),
  entry({ default: AccordionDescription, schema: accordionDescriptionSchema }),
  entry({ default: AccordionButton, schema: accordionButtonSchema }),
  entry(Countdown),
  entry({ default: CountdownHeading, schema: countdownHeadingSchema }),
  entry({ default: CountdownTimer, schema: countdownTimerSchema }),
  entry({ default: CountdownParagraph, schema: countdownParagraphSchema }),
  entry({ default: CountdownButton, schema: countdownButtonSchema }),
  entry(Articles),
  entry(ArticleItem),
  entry({ default: ArticlesHeading, schema: articlesHeadingSchema }),
  entry({ default: ArticlesViewAll, schema: articlesViewAllSchema }),
  entry({ default: ArticleItem.default, schema: articlesItemSchema }),
  entry(Highlight),
  entry({ default: HighlightHeading, schema: highlightHeadingSchema }),
  entry({ default: HighlightLabel, schema: highlightLabelSchema }),
  entry(HighlightTechnology),
  entry(HighlightBenefit),
  entry(Slideshow),
  entry(SlideshowSlide),
  entry({ default: SlideshowEyebrow, schema: slideshowEyebrowSchema }),
  entry({ default: SlideshowHeading, schema: slideshowHeadingSchema }),
  entry({ default: SlideshowDescription, schema: slideshowDescriptionSchema }),
  entry({ default: SlideshowButton, schema: slideshowButtonSchema }),
  entry(FeaturedProduct),
  ...(
    [
      [FeaturedProductShipping, FEATURED_PRODUCT_CHILD_SCHEMAS.shipping],
      [FeaturedProductHeading, FEATURED_PRODUCT_CHILD_SCHEMAS.heading],
      [FeaturedProductDescription, FEATURED_PRODUCT_CHILD_SCHEMAS.description],
      [FeaturedProductShopNow, FEATURED_PRODUCT_CHILD_SCHEMAS.shopNow],
      [FeaturedProductNote, FEATURED_PRODUCT_CHILD_SCHEMAS.note],
      [FeaturedProductImage, FEATURED_PRODUCT_CHILD_SCHEMAS.image],
    ] as const
  ).flatMap(([Component, schemas]) =>
    schemas.map((schema) => entry({ default: Component, schema })),
  ),
  entry({
    default: FeaturedProductSpecGroup,
    schema: featuredProductSpecGroupSchema,
  }),
  entry({
    default: FeaturedProductSpecRow,
    schema: featuredProductSpecRowSchema,
  }),
  entry({ default: CollectionShowcase, schema: collectionShowcaseSchema }),
  entry({
    default: ProductSliderBanner,
    schema: collectionShowcaseBannerSchema,
  }),
  entry(ProductSlider),
  entry({ default: ProductSliderBanner, schema: productSliderBannerSchema }),
  entry({ default: ProductSliderEyebrow, schema: productSliderEyebrowSchema }),
  entry({ default: ProductSliderHeading, schema: productSliderHeadingSchema }),
  entry({ default: ProductSliderProduct, schema: productSliderProductSchema }),
  entry(PromotionsTiles),
  entry({
    default: PromotionsTiles.PromotionsTile,
    schema: promotionsTileSchema,
  }),
  entry(Insta),
  entry({ default: InstaHeading, schema: instaHeadingSchema }),
  entry({ default: InstaFollow, schema: instaFollowSchema }),
  entry({ default: InstaItem, schema: instaItemSchema }),
  entry(PageHeading),
  entry(StoreMap),
  entry({ default: MapHeading, schema: mapHeadingSchema }),
  entry({ default: MapAddress, schema: mapAddressSchema }),
  entry({ default: MapOpeningHours, schema: mapOpeningHoursSchema }),
  entry({ default: MapDirections, schema: mapDirectionsSchema }),
  entry(ScrollingText),
  entry({ default: ScrollingTextPhrase, schema: scrollingTextPhraseSchema }),
  entry({
    default: ScrollingTextIconItem,
    schema: scrollingTextIconItemSchema,
  }),
  entry(Faq),
  entry({ default: FaqHeading, schema: faqHeadingSchema }),
  entry({ default: FaqDescription, schema: faqDescriptionSchema }),
  entry({ default: FaqSupport, schema: faqSupportSchema }),
  entry({ default: FaqItem, schema: faqItemSchema }),
];
