import {
  CatalogError,
  createCategory,
  createProduct,
  deleteCategory,
  deleteProduct,
  readCatalog,
  updateCategory,
  updateProduct,
  type CategoryInput,
  type ProductInput,
  type ProductSpecification,
} from "@/lib/catalog-db";
import { hasAdminSession, isAdminAuthConfigured } from "@/lib/admin-auth";
import { isValidContentImageUrl, isValidProductImageUrl } from "@/lib/image-url";

type Entity = "category" | "product";
type RequestBody = Record<string, unknown>;

function isRecord(value: unknown): value is RequestBody {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function readBody(request: Request): Promise<RequestBody> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new CatalogError("Request body must be valid JSON.", 400);
  }
  if (!isRecord(body)) {
    throw new CatalogError("Request body must be a JSON object.", 400);
  }
  return body;
}

function requireText(
  body: RequestBody,
  key: string,
  { optional = false }: { optional?: boolean } = {},
) {
  const value = body[key];
  if (optional && value === undefined) return "";
  if (typeof value !== "string") {
    throw new CatalogError(`"${key}" must be text.`, 400);
  }
  const trimmed = value.trim();
  if (!optional && !trimmed) {
    throw new CatalogError(`"${key}" is required.`, 400);
  }
  return trimmed;
}

function readSeoFields(body: RequestBody) {
  const seoIndexable = body.seoIndexable;
  if (seoIndexable !== undefined && typeof seoIndexable !== "boolean") {
    throw new CatalogError('"seoIndexable" must be true or false.', 400);
  }
  const seoTitle = requireText(body, "seoTitle", { optional: true });
  const seoDescription = requireText(body, "seoDescription", { optional: true });
  if (seoTitle.length > 70) throw new CatalogError('"seoTitle" cannot exceed 70 characters.', 400);
  if (seoDescription.length > 320) throw new CatalogError('"seoDescription" cannot exceed 320 characters.', 400);
  return {
    seoTitle,
    seoDescription,
    seoIndexable: seoIndexable !== false,
  };
}

function requireEntity(body: RequestBody): Entity {
  if (body.entity !== "category" && body.entity !== "product") {
    throw new CatalogError('"entity" must be "category" or "product".', 400);
  }
  return body.entity;
}

function readCategoryInput(body: RequestBody): CategoryInput {
  const parentId = body.parentId;
  if (parentId !== null && parentId !== undefined && typeof parentId !== "string") {
    throw new CatalogError('"parentId" must be a category id or null.', 400);
  }
  const imageUrl = requireText(body, "imageUrl", { optional: true });
  if (imageUrl && !isValidContentImageUrl(imageUrl)) {
    throw new CatalogError(
      '"imageUrl" must be a local image path or a Vercel Blob image URL.',
      400,
    );
  }
  return {
    name: requireText(body, "name"),
    description: requireText(body, "description", { optional: true }),
    imageUrl: imageUrl || null,
    parentId: typeof parentId === "string" && parentId ? parentId : null,
    ...readSeoFields(body),
  };
}

function readProductInput(body: RequestBody): ProductInput {
  const price = typeof body.price === "number" ? body.price : Number.NaN;
  if (!Number.isFinite(price) || price < 0) {
    throw new CatalogError('"price" must be a non-negative number.', 400);
  }
  const imageUrl = requireText(body, "imageUrl", { optional: true });
  if (imageUrl && !isValidProductImageUrl(imageUrl)) {
    throw new CatalogError(
      '"imageUrl" must be a local image in /image/products/ or /uploads/, or a Vercel Blob image URL.',
      400,
    );
  }
  if (body.status !== "Active" && body.status !== "Draft") {
    throw new CatalogError('"status" must be "Active" or "Draft".', 400);
  }
  const rawSpecifications = body.specifications ?? [];
  if (!Array.isArray(rawSpecifications) || rawSpecifications.length > 100) {
    throw new CatalogError('"specifications" must be a list of at most 100 entries.', 400);
  }
  const specifications: ProductSpecification[] = rawSpecifications.map((item, index) => {
    if (!isRecord(item)) throw new CatalogError(`Specification ${index + 1} must have a name and value.`, 400);
    const name = typeof item.name === "string" ? item.name.trim() : "";
    const value = typeof item.value === "string" ? item.value.trim() : "";
    if (!name || !value || name.length > 100 || value.length > 500) {
      throw new CatalogError(`Specification ${index + 1} must have a name (up to 100 characters) and value (up to 500 characters).`, 400);
    }
    return { name, value };
  });
  const keywords = requireText(body, "keywords", { optional: true });
  if (keywords.length > 500) {
    throw new CatalogError('"keywords" cannot exceed 500 characters.', 400);
  }
  return {
    name: requireText(body, "name"),
    sku: requireText(body, "sku"),
    description: requireText(body, "description", { optional: true }),
    features: requireText(body, "features", { optional: true }),
    specifications,
    price,
    imageUrl: imageUrl || null,
    status: body.status,
    categoryId: requireText(body, "categoryId"),
    keywords,
    ...readSeoFields(body),
  };
}

async function checkAdmin(request: Request) {
  if (!isAdminAuthConfigured()) {
    return Response.json(
      {
        error:
          "Admin sign-in is not configured. Set ADMIN_PASSWORD and ADMIN_SESSION_SECRET.",
      },
      { status: 503 },
    );
  }
  if (!hasAdminSession(request)) {
    return Response.json({ error: "Sign in to manage catalog data." }, { status: 401 });
  }
  return null;
}

function handleError(error: unknown) {
  if (error instanceof CatalogError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? error.code
      : undefined;
  if (code === "23505") {
    return Response.json(
      { error: "That SKU is already in use." },
      { status: 409 },
    );
  }
  if (code === "23503") {
    return Response.json(
      { error: "Choose an existing category before saving this product." },
      { status: 400 },
    );
  }
  console.error("Catalog API error:", error);
  return Response.json(
    {
      error:
        "Unable to access the catalog. Check the database configuration and schema.",
    },
    { status: 500 },
  );
}

export async function GET(request: Request) {
  const unauthorized = await checkAdmin(request);
  if (unauthorized) return unauthorized;
  try {
    return Response.json({ catalog: await readCatalog() });
  } catch (error) {
    return handleError(error);
  }
}

export async function POST(request: Request) {
  const unauthorized = await checkAdmin(request);
  if (unauthorized) return unauthorized;
  try {
    const body = await readBody(request);
    const entity = requireEntity(body);
    if (entity === "category") {
      await createCategory(readCategoryInput(body));
    } else {
      await createProduct(readProductInput(body));
    }
    return Response.json({ catalog: await readCatalog() }, { status: 201 });
  } catch (error) {
    return handleError(error);
  }
}

export async function PUT(request: Request) {
  const unauthorized = await checkAdmin(request);
  if (unauthorized) return unauthorized;
  try {
    const body = await readBody(request);
    const entity = requireEntity(body);
    const id = requireText(body, "id");
    if (entity === "category") {
      const category = readCategoryInput(body);
      await updateCategory(id, {
        name: category.name,
        description: category.description,
        imageUrl: category.imageUrl,
        seoTitle: category.seoTitle,
        seoDescription: category.seoDescription,
        seoIndexable: category.seoIndexable,
      });
    } else {
      await updateProduct(id, readProductInput(body));
    }
    return Response.json({ catalog: await readCatalog() });
  } catch (error) {
    return handleError(error);
  }
}

export async function DELETE(request: Request) {
  const unauthorized = await checkAdmin(request);
  if (unauthorized) return unauthorized;
  try {
    const body = await readBody(request);
    const entity = requireEntity(body);
    const id = requireText(body, "id");
    if (entity === "category") {
      await deleteCategory(id);
    } else {
      await deleteProduct(id);
    }
    return Response.json({ catalog: await readCatalog() });
  } catch (error) {
    return handleError(error);
  }
}
