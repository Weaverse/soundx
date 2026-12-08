export const DEMO_ICON_PATHS = {
  "volume-x": "M11 5 6 9H3v6h3l5 4z M16 9l6 6m0-6-6 6",
  "battery-charging":
    "M7 7H3a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h4m7 0h4a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3m8 4v2M12 7l-3 5h4l-3 5",
  headphones:
    "M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3",
  sliders: "M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M1 14h6m2-6h6m2 8h6",
  radio:
    "M10.6 10.6a2 2 0 1 0 2.8 2.8 2 2 0 0 0-2.8-2.8ZM7.8 7.8a6 6 0 0 0 0 8.4m8.4 0a6 6 0 0 0 0-8.4M5 5a10 10 0 0 0 0 14m14 0a10 10 0 0 0 0-14",
  heart:
    "M20.8 4.6a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z",
  waveform: "M3 10v4m4-7v10m5-14v18m5-14v10m4-7v4",
  shield: "M12 22s8-4 8-11V5l-8-3-8 3v6c0 7 8 11 8 11Z",
  wireless:
    "M2 8a16 16 0 0 1 20 0M5 12a11 11 0 0 1 14 0m-11 4a6 6 0 0 1 8 0m-4 4h.01",
  portable: "M8 7V4h8v3M4 7h16v13H4z",
  stereo:
    "M3 4h7v16H3zm11 0h7v16h-7zM6.5 8h.01m10.99 0h.01M6.5 15h.01m10.99 0h.01",
  fit: "M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6m-7-9 3 3 5-6",
  setup: "M9 5H5v16h14V5h-4M9 3h6v4H9zm-1 11 3 3 5-5",
  organization: "M3 4h18v6H3zm0 10h18v6H3zm7-7h4m-4 10h4",
  travel: "M22 2 9 15m13-13-7 20-6-7-7-6 20-7Z",
  ecosystem: "M12 2 3 7l9 5 9-5-9-5ZM3 12l9 5 9-5M3 17l9 5 9-5",
};

export type DemoIcon = keyof typeof DEMO_ICON_PATHS;
export type DemoImage = { url: string; alt: string };
export type DemoRowSlot = "row1" | "row2";

type DemoText = {
  type: "text";
  value: string;
  bold: boolean;
  italic: boolean;
};

export type DemoInline =
  | DemoText
  | { type: "link"; href: string; title?: string; children: DemoText[] };

export type DemoRichBlock =
  | { type: "paragraph"; children: DemoInline[] }
  | {
      type: "heading";
      tag: `h${1 | 2 | 3 | 4 | 5 | 6}`;
      children: DemoInline[];
    }
  | { type: "list"; ordered: boolean; items: DemoInline[][] };

export type ProductDemo = {
  headline?: string;
  subheading?: string;
  summary?: string;
  featuresHeading?: string;
  momentsHeading?: string;
  rows: Partial<
    Record<
      DemoRowSlot,
      {
        image?: DemoImage & { cropPosition?: string };
        title?: string;
        copy?: DemoRichBlock[];
        insightTitle?: string;
        insightBody?: string;
      }
    >
  >;
  features: {
    id: string;
    icon?: DemoIcon;
    title: string;
    description: string;
  }[];
  scenarios: {
    id: string;
    image: DemoImage;
    title: string;
    caption?: string;
  }[];
};
