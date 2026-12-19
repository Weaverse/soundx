"use client";

import { createContext } from "react";

export type SlideshowHeight = "design-default" | "small" | "medium" | "large";

export const HOME_HERO_SLIDESHOW = createContext<string | undefined>(undefined);

export const SLIDESHOW_CONTEXT = createContext<{
  activeId?: string;
  firstId?: string;
  visited?: ReadonlySet<string>;
  pendingId?: string;
  activate: (id: string) => void;
  priority: boolean;
  height: SlideshowHeight;
  centered: boolean;
  studio: boolean;
} | null>(null);
