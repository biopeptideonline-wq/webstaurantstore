import { cache } from "react";
import { readCatalog } from "./catalog-db";
import { readStorefrontPageContent } from "./storefront-content-db";

export const readStorefrontCatalog = cache(readCatalog);
export const readStorefrontPage = cache(readStorefrontPageContent);
