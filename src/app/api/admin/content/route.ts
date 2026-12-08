import {
  readStorefrontPageContent,
  saveStorefrontPageContent,
} from "@/lib/storefront-content-db";
import type {
  StorefrontContentSection,
  StorefrontPageContent,
  StorefrontPromo,
  StorefrontSectionType,
} from "@/lib/storefront-content-types";
import { readCatalog, CatalogError } from "@/lib/catalog-db";
import { hasAdminSession, isAdminAuthConfigured } from "@/lib/admin-auth";
import { isValidContentImageUrl } from "@/lib/image-url";

type JsonRecord = Record<string, unknown>;

const sectionTypes: StorefrontSectionType[] = [
  "banner",
  "promotions",
  "categories",
  "featured-products",
  "related-products",
];

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function text(value: unknown, name: string, maxLength = 2000) {
  if (typeof value !== "string") {
    throw new CatalogError(`"${name}" must be text.`, 400);
  }
  if (value.length > maxLength) {
    throw new CatalogError(`"${name}" is too long.`, 400);
  }
  return value.trim();
}

function imagePath(value: unknown, name: string) {
  const imageUrl = text(value, name, 500);
  if (imageUrl && !isValidContentImageUrl(imageUrl)) {
    throw new CatalogError(
      `"${name}" must be a local image path or a Vercel Blob image URL.`,
      400,
    );
  }
  return imageUrl;
}

function heroImageList(value: unknown, legacyImage: unknown) {
  const images = value === undefined
    ? (typeof legacyImage === "string" && legacyImage ? [legacyImage] : [])
    : value;
  if (!Array.isArray(images) || images.length > 10) {
    throw new CatalogError('"hero images" must contain 10 images or fewer.', 400);
  }
  return images.map((image) => imagePath(image, "hero image"));
}

function linkPath(value: unknown, name: string) {
  const linkUrl = text(value, name, 500);
  if (linkUrl && !linkUrl.startsWith("/") && !linkUrl.startsWith("#") && !/^https:\/\//i.test(linkUrl)) {
    throw new CatalogError(`"${name}" must be a site path or an HTTPS link.`, 400);
  }
  if (linkUrl.startsWith("//")) {
    throw new CatalogError(`"${name}" must not be a protocol-relative link.`, 400);
  }
  return linkUrl;
}

function stringList(value: unknown, name: string) {
  if (!Array.isArray(value) || value.length > 250 || !value.every((item) => typeof item === "string")) {
    throw new CatalogError(`"${name}" must be a list of ids.`, 400);
  }
  return [...new Set(value.map((item) => item.trim()).filter(Boolean))];
}

function imageMap(value: unknown) {
  if (value === undefined) return {};
  if (!isRecord(value) || Object.keys(value).length > 250) {
    throw new CatalogError('"section "itemImages" must be an image map.', 400);
  }
  return Object.fromEntries(
    Object.entries(value).map(([id, imageUrl]) => [
      id,
      imagePath(imageUrl, "category image"),
    ]),
  );
}

function readPromo(value: unknown): StorefrontPromo {
  if (!isRecord(value)) throw new CatalogError("Each promotion must be an object.", 400);
  return {
    id: text(value.id, "promotion id", 100),
    title: text(value.title, "promotion title", 180),
    subtitle: text(value.subtitle, "promotion subtitle", 300),
    code: text(value.code, "promotion code", 60),
    imageUrl: imagePath(value.imageUrl, "promotion image"),
    linkLabel: text(value.linkLabel, "promotion link label", 80),
    linkUrl: linkPath(value.linkUrl, "promotion link"),
  };
}

function readSection(value: unknown): StorefrontContentSection {
  if (!isRecord(value) || !sectionTypes.includes(value.type as StorefrontSectionType)) {
    throw new CatalogError("A content section has an invalid type.", 400);
  }
  if (typeof value.enabled !== "boolean") {
    throw new CatalogError('Section "enabled" must be true or false.', 400);
  }
  if (!Array.isArray(value.promos) || value.promos.length > 20) {
    throw new CatalogError('Section "promos" must be a list of 20 items or fewer.', 400);
  }
  return {
    id: text(value.id, "section id", 100),
    type: value.type as StorefrontSectionType,
    title: text(value.title, "section title", 180),
    enabled: value.enabled,
    itemIds: stringList(value.itemIds, "section itemIds"),
    itemImages: imageMap(value.itemImages),
    promos: value.promos.map(readPromo),
  };
}

function readContent(value: unknown): StorefrontPageContent {
  if (!isRecord(value) || !isRecord(value.hero)) {
    throw new CatalogError("Page content must include a hero and sections.", 400);
  }
  if (!Array.isArray(value.sections) || value.sections.length > 30) {
    throw new CatalogError("A page can have up to 30 content sections.", 400);
  }
  return {
    hero: {
      eyebrow: text(value.hero.eyebrow, "hero eyebrow", 120),
      title: text(value.hero.title, "hero title", 240),
      description: text(value.hero.description, "hero description", 2000),
      imageUrl: imagePath(value.hero.imageUrl ?? "", "hero image"),
      images: heroImageList(value.hero.images, value.hero.imageUrl),
      ctaLabel: text(value.hero.ctaLabel, "hero button label", 100),
      ctaUrl: linkPath(value.hero.ctaUrl, "hero button link"),
    },
    sections: value.sections.map(readSection),
  };
}

async function checkAdmin(request: Request) {
  if (!isAdminAuthConfigured()) {
    return Response.json(
      { error: "Admin sign-in is not configured." },
      { status: 503 },
    );
  }
  if (!hasAdminSession(request)) {
    return Response.json({ error: "Sign in to manage storefront content." }, { status: 401 });
  }
  return null;
}

function handleError(error: unknown) {
  if (error instanceof CatalogError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  console.error("Storefront content API error:", error);
  return Response.json(
    { error: "Unable to access storefront content. Check the database configuration." },
    { status: 500 },
  );
}

export async function GET(request: Request) {
  const unauthorized = await checkAdmin(request);
  if (unauthorized) return unauthorized;
  try {
    const pageKey = new URL(request.url).searchParams.get("pageKey")?.trim();
    if (!pageKey) return Response.json({ error: "Choose a page to edit." }, { status: 400 });
    if (pageKey !== "home") {
      const { categories } = await readCatalog();
      if (!categories.some((category) => category.id === pageKey)) {
        return Response.json({ error: "Page category not found." }, { status: 404 });
      }
    }
    return Response.json({ content: await readStorefrontPageContent(pageKey) });
  } catch (error) {
    return handleError(error);
  }
}

export async function PUT(request: Request) {
  const unauthorized = await checkAdmin(request);
  if (unauthorized) return unauthorized;
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new CatalogError("Request body must be valid JSON.", 400);
    }
    if (!isRecord(body) || typeof body.pageKey !== "string" || !body.pageKey.trim()) {
      throw new CatalogError('A "pageKey" is required.', 400);
    }
    const pageKey = body.pageKey.trim();
    if (pageKey !== "home") {
      const { categories } = await readCatalog();
      if (!categories.some((category) => category.id === pageKey)) {
        throw new CatalogError("Page category not found.", 404);
      }
    }
    const content = readContent(body.content);
    const { categories, products } = await readCatalog();
    const categoryIds = new Set(categories.map((category) => category.id));
    const productIds = new Set(products.map((product) => product.id));
    for (const section of content.sections) {
      if (section.type === "categories" && section.itemIds.some((id) => !categoryIds.has(id))) {
        throw new CatalogError("A selected category no longer exists.", 400);
      }
      if (
        (section.type === "featured-products" || section.type === "related-products") &&
        section.itemIds.some((id) => !productIds.has(id))
      ) {
        throw new CatalogError("A selected product no longer exists.", 400);
      }
    }
    await saveStorefrontPageContent(pageKey, content);
    return Response.json({ content });
  } catch (error) {
    return handleError(error);
  }
}
