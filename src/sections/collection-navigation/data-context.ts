"use client";

import { createContext } from "react";

import type { CollectionDirectoryData } from "@/lib/storefront/collection-directory";

export const COLLECTION_NAVIGATION_DIRECTORY_PROMISE = createContext<
  Promise<CollectionDirectoryData | undefined> | undefined
>(undefined);
