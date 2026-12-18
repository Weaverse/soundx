import { createSchema } from "@weaverse/hydrogen/next";
import { CONTACT_FIELDS } from "@/lib/contact/fields";
import { STATIC_CONTENT } from "@/lib/i18n/static-content";
import { headingLevelInput } from "@/sections/heading-level";

export const CONTACT_DEFAULTS = {
  image: {
    url: "/sections/image-with-text/speaker.png",
    width: 1254,
    height: 1254,
  },
  imageAltText: "Speaker in a living room",
  imagePosition: "center center",
  heading: "Send us a message",
  headingLevel: "design-default",
  description:
    "Need help with an order, a return, or choosing the right gear? Tell us what you need.",
  nameLabel: STATIC_CONTENT.contactForm.name,
  namePlaceholder: "Your name",
  emailLabel: STATIC_CONTENT.contactForm.email,
  emailPlaceholder: "you@example.com",
  phoneLabel: STATIC_CONTENT.contactForm.phone,
  phonePlaceholder: "Your phone number",
  companyLabel: STATIC_CONTENT.contactForm.company,
  companyPlaceholder: "Your company",
  messageLabel: STATIC_CONTENT.contactForm.message,
  messagePlaceholder: "How can we help?",
  submitLabel: "Send message",
  successMessage: "Thanks! Your message was submitted.",
};

export const schema = createSchema({
  type: "contact-page-form",
  title: "Contact Page Form",
  limit: 1,
  enabled: ({ group, page }) => group === "body" && page.type === "CUSTOM",
  settings: [
    {
      group: "Image",
      inputs: [
        {
          type: "image",
          name: "image",
          label: "Image",
          defaultValue: CONTACT_DEFAULTS.image,
        },
        {
          type: "text",
          name: "imageAltText",
          label: "Image alternative text",
          defaultValue: CONTACT_DEFAULTS.imageAltText,
        },
        {
          type: "position",
          name: "imagePosition",
          label: "Image position",
          defaultValue: CONTACT_DEFAULTS.imagePosition,
        },
      ],
    },
    {
      group: "Introduction",
      inputs: [
        {
          type: "text",
          name: "heading",
          label: "Heading",
          defaultValue: CONTACT_DEFAULTS.heading,
        },
        headingLevelInput(),
        {
          type: "textarea",
          name: "description",
          label: "Description",
          defaultValue: CONTACT_DEFAULTS.description,
        },
      ],
    },
    {
      group: "Fields",
      inputs: CONTACT_FIELDS.flatMap(({ name }) =>
        (["Label", "Placeholder"] as const).map((suffix) => ({
          type: "text" as const,
          name: `${name}${suffix}`,
          label: `${STATIC_CONTENT.contactForm[name]} ${suffix.toLowerCase()}`,
          defaultValue: CONTACT_DEFAULTS[`${name}${suffix}`],
        })),
      ),
    },
    {
      group: "Submission",
      inputs: [
        {
          type: "text",
          name: "submitLabel",
          label: "Button label",
          defaultValue: CONTACT_DEFAULTS.submitLabel,
        },
        {
          type: "textarea",
          name: "successMessage",
          label: "Success message",
          defaultValue: CONTACT_DEFAULTS.successMessage,
        },
      ],
    },
  ],
  presets: CONTACT_DEFAULTS,
});
