"use client";

import dynamic from "next/dynamic";

// Studio restores authored draft settings on the client. Do not hydrate its
// canvas against SDK server markup that can still contain schema defaults.
export const ContactStudioCanvas = dynamic(
  () => import("@/lib/weaverse/page").then((module) => module.WeaversePage),
  { ssr: false },
);
