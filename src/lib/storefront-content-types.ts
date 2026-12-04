export type StorefrontSectionType =
  | "banner"
  | "promotions"
  | "categories"
  | "featured-products"
  | "related-products";

export type StorefrontPromo = {
  id: string;
  title: string;
  subtitle: string;
  code: string;
  imageUrl: string;
  linkLabel: string;
  linkUrl: string;
};

export type StorefrontContentSection = {
  id: string;
  type: StorefrontSectionType;
  title: string;
  enabled: boolean;
  itemIds: string[];
  itemImages: Record<string, string>;
  promos: StorefrontPromo[];
};

export type StorefrontHero = {
  eyebrow: string;
  title: string;
  description: string;
  /** Legacy single-image field retained for existing saved pages. */
  imageUrl: string;
  images: string[];
  ctaLabel: string;
  ctaUrl: string;
};

export type StorefrontPageContent = {
  hero: StorefrontHero;
  sections: StorefrontContentSection[];
};
