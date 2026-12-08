import { createWeaverseNextServerClient } from "@weaverse/hydrogen/next/server";
import { SECTION_SCHEMAS } from "../../src/lib/weaverse/section-schemas";
import type { ProductDataContext } from "../../src/sections/main-product/context";

export const QUIETFORM_HANDLE = "sonic-quietform";
export const DEMO_FIXTURE_PROJECT = "soundx-demo-fixture";

const HEADPHONES = {
  url: "/sections/image-with-text/headphones-closeup.png",
  alt: "Listener wearing headphones",
};
const SPEAKER = {
  url: "/sections/image-with-text/terrace-speaker.png",
  alt: "Speaker in a sunlit room",
};
const SOUNDBAR = {
  url: "/sections/content-grid/soundbar-dark.png",
  alt: "Soundbar in a dim living room",
};

export const QUIETFORM_DEMO_CONTEXT: ProductDataContext = {
  product: {
    title: "Sonic Quietform",
    vendor: "SoundX",
    description: "Generic description for the Main Product disclosure.",
    summary: "Generic truncated description for the Main Product summary.",
    requiresSellingPlan: false,
    collection: null,
    selected: {
      id: "gid://shopify/ProductVariant/53843600572710",
      availableForSale: true,
      currentlyNotInStock: false,
      quantityAvailable: 3,
      requiresComponents: false,
      selectedOptions: [
        { name: "Finish", value: "Onyx" },
        { name: "Warranty", value: "6 months" },
      ],
      price: { amount: "125.99", currencyCode: "USD" },
      compareAtPrice: null,
      image: null,
    },
    images: [],
    options: [],
  },
  specificationsIntro: "Quietform technical specifications.",
  specifications: [
    {
      id: "audio",
      title: "Technical details",
      items: [
        {
          id: "playtime",
          key: "playtime",
          label: "Battery life",
          value: "44 hours",
        },
        {
          id: "driver_size",
          key: "driver_size",
          label: "Driver size",
          value: "42 mm dynamic",
        },
        { id: "weight", key: "weight", label: "Weight", value: "248 g" },
      ],
    },
  ],
  demo: {
    headline: "Engineered for Silence. Designed for Sound.",
    subheading:
      "A closer look at how Quietform is built for everyday listening. Explore the design, materials, and details behind the headphones.",
    summary: "Quietform editorial summary from Shopify.",
    rows: {
      row1: {
        image: { ...HEADPHONES, cropPosition: "right top" },
        title: "Noise Cancellation Technology",
        copy: [
          {
            type: "paragraph",
            children: [
              {
                type: "text",
                value:
                  "Step into a quieter listening space, from a busy commute to an afternoon at the office. Hear more of the music and less of the world around you.",
                bold: false,
                italic: false,
              },
            ],
          },
        ],
        insightTitle: "Adaptive optimization",
        insightBody:
          "The listening experience adapts to your surroundings so you can keep your attention on the music.",
      },
      row2: {
        image: SPEAKER,
        title: "Sound Quality & Hi-Res Audio",
        copy: [
          {
            type: "paragraph",
            children: [
              {
                type: "text",
                value:
                  "Listen for the subtle textures in a familiar recording. Deep bass, clear mids, and crisp highs bring the details into focus.",
                bold: false,
                italic: false,
              },
            ],
          },
        ],
        insightTitle: "A closer listen",
        insightBody:
          "Play a track you know well and listen for the space between instruments.",
      },
    },
    features: [
      {
        id: "noise",
        icon: "volume-x",
        title: "Noise Cancellation",
        description:
          "Find a quieter space for listening when the world around you gets busy.",
      },
      {
        id: "battery",
        icon: "battery-charging",
        title: "Battery Life",
        description:
          "Plan for long listening sessions with up to 44 hours of playtime.",
      },
      {
        id: "audio",
        icon: "headphones",
        title: "Hi-Res Audio",
        description:
          "Hear the texture of a recording, from the first note to the final fade.",
      },
      {
        id: "eq",
        icon: "sliders",
        title: "Adaptive EQ",
        description:
          "Adjust the sound as you switch between music and spoken audio.",
      },
      {
        id: "device",
        icon: "radio",
        title: "Multipoint Connection",
        description: "Move between your laptop and phone as your day changes.",
      },
      {
        id: "fit",
        icon: "heart",
        title: "Comfortable Memory Foam",
        description: "Soft ear pads make room for extended listening sessions.",
      },
    ],
    scenarios: [
      {
        id: "commute",
        image: HEADPHONES,
        title: "Commuting",
        caption: "Take your music across town.",
      },
      {
        id: "studio",
        image: SPEAKER,
        title: "Studio",
        caption: "Listen for the details.",
      },
      {
        id: "relax",
        image: SOUNDBAR,
        title: "Relaxing",
        caption: "Make time to unwind.",
      },
    ],
  },
};

export async function createQuietformDemoPage() {
  let load = (sectionType: string) =>
    createWeaverseNextServerClient({
      components: SECTION_SCHEMAS.map((schema) => ({
        schema,
        default: () => null,
      })),
      projectId: DEMO_FIXTURE_PROJECT,
      requestContext: {
        pathname: `/products/${QUIETFORM_HANDLE}`,
        pageType: "PRODUCT",
        handle: QUIETFORM_HANDLE,
        searchParams: new URLSearchParams({
          isPreviewMode: "true",
          sectionType,
        }),
      },
    }).loadPage({ type: "PRODUCT", handle: QUIETFORM_HANDLE });
  let [main, demo] = await Promise.all([
    load("main-product"),
    load("product-demo"),
  ]);
  if (!main || !demo)
    throw new Error("Unable to create the SDK fixture presets.");
  let root = main.page.items.find(({ id }) => id === main.page.rootId);
  let demoRoot = demo.page.items.find(({ id }) => id === demo.page.rootId);
  if (!root?.children || !demoRoot?.children)
    throw new Error("Missing SDK fixture roots.");

  root.children = [...root.children, ...demoRoot.children].map(({ id }) => ({
    id,
  }));
  main.page.items.push(
    ...demo.page.items.filter(({ id }) => id !== demoRoot.id),
  );
  main.page.id = "soundx-quietform-saved-fixture";
  main.configs = {
    ...main.configs,
    isPreviewMode: false,
    isDesignMode: false,
    sectionType: "",
  };
  return main;
}
