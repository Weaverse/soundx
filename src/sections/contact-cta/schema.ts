import { createSchema } from "@weaverse/hydrogen/next";
import { headingLevelInput } from "@/sections/heading-level";
import { SECTION_LAYOUT_INPUTS } from "@/sections/section-layout";

export const schema = createSchema({
  type: "contact-cta",
  title: "Contact CTA",
  settings: [
    {
      group: "Content",
      inputs: [
        { type: "text", name: "heading", label: "Heading", defaultValue: "" },
        headingLevelInput(),
        { type: "textarea", name: "body", label: "Body", defaultValue: "" },
        {
          type: "text",
          name: "buttonLabel",
          label: "Button label",
          defaultValue: "",
        },
        {
          type: "url",
          name: "buttonLink",
          label: "Button link",
          defaultValue: "",
        },
      ],
    },
    {
      group: "Style",
      inputs: [
        {
          type: "color",
          name: "backgroundColor",
          label: "Card background",
          defaultValue: "",
        },
      ],
    },
    { group: "Layout", inputs: [...SECTION_LAYOUT_INPUTS] },
  ],
  presets: {
    heading: "Not sure where to start?",
    headingLevel: "design-default",
    body: "Tell us what you listen to and where. We’ll help you narrow down the options.",
    buttonLabel: "Contact Us",
    buttonLink: "",
    backgroundColor: "",
    contentWidth: "design-default",
    verticalPadding: "design-default",
  },
});
