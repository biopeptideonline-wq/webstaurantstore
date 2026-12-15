import {
  neon,
  type NeonQueryFunction,
} from "@neondatabase/serverless";

export type CategoryInput = {
  name: string;
  description: string;
  imageUrl: string | null;
  parentId: string | null;
  seoTitle: string;
  seoDescription: string;
  seoIndexable: boolean;
};

export type ProductSpecification = { name: string; value: string };

export type ProductInput = {
  name: string;
  sku: string;
  description: string;
  features: string;
  specifications: ProductSpecification[];
  price: number;
  imageUrl: string | null;
  status: "Active" | "Draft";
  categoryId: string;
  keywords: string;
  seoTitle: string;
  seoDescription: string;
  seoIndexable: boolean;
};

export type CatalogCategory = {
  id: string;
  name: string;
  description: string;
  imageUrl: string | null;
  parentId: string | null;
  createdAt: string;
  updatedAt: string;
  seoTitle: string | null;
  seoDescription: string | null;
  seoIndexable: boolean;
};

export type CatalogProduct = {
  id: string;
  name: string;
  sku: string;
  description: string;
  features: string;
  specifications: ProductSpecification[];
  price: number;
  imageUrl: string | null;
  status: "Active" | "Draft";
  categoryId: string;
  categoryName: string;
  createdAt: string;
  updatedAt: string;
  keywords: string;
  seoTitle: string | null;
  seoDescription: string | null;
  seoIndexable: boolean;
};

export class CatalogError extends Error {
  constructor(
    message: string,
    public readonly status = 500,
  ) {
    super(message);
    this.name = "CatalogError";
  }
}

function parseProductStatus(value: unknown): ProductInput["status"] {
  if (value !== "Active" && value !== "Draft") {
    throw new CatalogError("The database contains an invalid product status.");
  }
  return value;
}

let client: NeonQueryFunction<false, false> | undefined;
let seoColumnsReady: Promise<void> | undefined;

function getSql() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new CatalogError(
      "Database is not configured. Set DATABASE_URL in your local .env file.",
      503,
    );
  }
  if (!client) client = neon(connectionString);
  return client;
}

async function ensureSeoColumns() {
  if (!seoColumnsReady) {
    const sql = getSql();
    seoColumnsReady = (async () => {
      await sql`ALTER TABLE catalog_categories ADD COLUMN IF NOT EXISTS image_url text`;
      await sql`ALTER TABLE catalog_categories ADD COLUMN IF NOT EXISTS seo_title text`;
      await sql`ALTER TABLE catalog_categories ADD COLUMN IF NOT EXISTS seo_description text`;
      await sql`ALTER TABLE catalog_categories ADD COLUMN IF NOT EXISTS seo_indexable boolean NOT NULL DEFAULT true`;
      await sql`ALTER TABLE catalog_products ADD COLUMN IF NOT EXISTS seo_title text`;
      await sql`ALTER TABLE catalog_products ADD COLUMN IF NOT EXISTS seo_description text`;
      await sql`ALTER TABLE catalog_products ADD COLUMN IF NOT EXISTS seo_indexable boolean NOT NULL DEFAULT true`;
      await sql`ALTER TABLE catalog_products ADD COLUMN IF NOT EXISTS keywords text NOT NULL DEFAULT ''`;
      await sql`ALTER TABLE catalog_products ADD COLUMN IF NOT EXISTS features text NOT NULL DEFAULT ''`;
      await sql`ALTER TABLE catalog_products ADD COLUMN IF NOT EXISTS specifications jsonb NOT NULL DEFAULT '[]'::jsonb`;
    })().catch((error: unknown) => {
      seoColumnsReady = undefined;
      throw error;
    });
  }
  await seoColumnsReady;
}

export async function readCatalog() {
  await ensureSeoColumns();
  const sql = getSql();
  const [categoryRows, productRows] = await Promise.all([
    sql`
      SELECT id, name, description, image_url AS "imageUrl", parent_id AS "parentId", created_at::text AS "createdAt",
        updated_at::text AS "updatedAt",
        seo_title AS "seoTitle", seo_description AS "seoDescription", seo_indexable AS "seoIndexable"
      FROM catalog_categories
      ORDER BY name
    `,
    sql`
      SELECT
        product.id,
        product.name,
        product.sku,
        product.description,
        product.features,
        product.specifications,
        product.price::float8 AS price,
        product.image_url AS "imageUrl",
        product.status,
        product.category_id AS "categoryId",
        category.name AS "categoryName",
        product.created_at::text AS "createdAt",
        product.updated_at::text AS "updatedAt",
        product.keywords,
        product.seo_title AS "seoTitle",
        product.seo_description AS "seoDescription",
        product.seo_indexable AS "seoIndexable"
      FROM catalog_products AS product
      JOIN catalog_categories AS category ON category.id = product.category_id
      ORDER BY product.created_at DESC, product.name
    `,
  ]);
  return {
    categories: categoryRows.map((row) => ({
      id: String(row.id),
      name: String(row.name),
      description: String(row.description),
      imageUrl: typeof row.imageUrl === "string" ? row.imageUrl : null,
      parentId: typeof row.parentId === "string" ? row.parentId : null,
      createdAt: String(row.createdAt),
      updatedAt: String(row.updatedAt),
      seoTitle: typeof row.seoTitle === "string" ? row.seoTitle : null,
      seoDescription: typeof row.seoDescription === "string" ? row.seoDescription : null,
      seoIndexable: row.seoIndexable !== false,
    })) satisfies CatalogCategory[],
    products: productRows.map((row) => ({
      id: String(row.id),
      name: String(row.name),
      sku: String(row.sku),
      description: String(row.description),
      features: String(row.features ?? ""),
      specifications: parseSpecifications(row.specifications),
      price: Number(row.price),
      imageUrl: typeof row.imageUrl === "string" ? row.imageUrl : null,
      status: parseProductStatus(row.status),
      categoryId: String(row.categoryId),
      categoryName: String(row.categoryName),
      createdAt: String(row.createdAt),
      updatedAt: String(row.updatedAt),
      keywords: String(row.keywords ?? ""),
      seoTitle: typeof row.seoTitle === "string" ? row.seoTitle : null,
      seoDescription: typeof row.seoDescription === "string" ? row.seoDescription : null,
      seoIndexable: row.seoIndexable !== false,
    })) satisfies CatalogProduct[],
  };
}

function parseSpecifications(value: unknown): ProductSpecification[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    if (typeof row.name !== "string" || typeof row.value !== "string") return [];
    const name = row.name.trim();
    const specValue = row.value.trim();
    return name && specValue ? [{ name, value: specValue }] : [];
  });
}

export async function createCategory(input: CategoryInput) {
  await ensureSeoColumns();
  const sql = getSql();
  await sql`
    INSERT INTO catalog_categories
      (id, name, description, image_url, parent_id, seo_title, seo_description, seo_indexable)
    VALUES (
      ${crypto.randomUUID()}, ${input.name}, ${input.description}, ${input.imageUrl}, ${input.parentId},
      ${input.seoTitle}, ${input.seoDescription}, ${input.seoIndexable}
    )
  `;
}

export async function updateCategory(
  id: string,
  input: Pick<CategoryInput, "name" | "description" | "imageUrl" | "seoTitle" | "seoDescription" | "seoIndexable">,
) {
  await ensureSeoColumns();
  const sql = getSql();
  const rows = await sql`
    UPDATE catalog_categories
    SET name = ${input.name}, description = ${input.description}, image_url = ${input.imageUrl},
      seo_title = ${input.seoTitle}, seo_description = ${input.seoDescription},
      seo_indexable = ${input.seoIndexable}, updated_at = now()
    WHERE id = ${id}
    RETURNING id
  `;
  if (rows.length === 0) {
    throw new CatalogError("Category not found.", 404);
  }
}

export async function deleteCategory(id: string) {
  const sql = getSql();
  const [childRows, productRows] = await Promise.all([
    sql`SELECT 1 FROM catalog_categories WHERE parent_id = ${id} LIMIT 1`,
    sql`SELECT 1 FROM catalog_products WHERE category_id = ${id} LIMIT 1`,
  ]);
  if (childRows.length > 0 || productRows.length > 0) {
    throw new CatalogError(
      "Move this category’s products and child categories before deleting it.",
      409,
    );
  }
  const deleted = await sql`
    DELETE FROM catalog_categories WHERE id = ${id} RETURNING id
  `;
  if (deleted.length === 0) {
    throw new CatalogError("Category not found.", 404);
  }
}

export async function createProduct(input: ProductInput) {
  await ensureSeoColumns();
  const sql = getSql();
  await sql`
    INSERT INTO catalog_products
      (id, name, sku, description, price, image_url, status, category_id,
        keywords, seo_title, seo_description, seo_indexable, features, specifications)
    VALUES (
      ${crypto.randomUUID()},
      ${input.name},
      ${input.sku},
      ${input.description},
      ${input.price},
      ${input.imageUrl},
      ${input.status},
      ${input.categoryId},
      ${input.keywords},
      ${input.seoTitle}, ${input.seoDescription}, ${input.seoIndexable}, ${input.features}, ${JSON.stringify(input.specifications)}::jsonb
    )
  `;
}

export async function updateProduct(id: string, input: ProductInput) {
  await ensureSeoColumns();
  const sql = getSql();
  const rows = await sql`
    UPDATE catalog_products
    SET
      name = ${input.name},
      sku = ${input.sku},
      description = ${input.description},
      features = ${input.features},
      specifications = ${JSON.stringify(input.specifications)}::jsonb,
      price = ${input.price},
      image_url = ${input.imageUrl},
      status = ${input.status},
      category_id = ${input.categoryId},
      keywords = ${input.keywords},
      seo_title = ${input.seoTitle},
      seo_description = ${input.seoDescription},
      seo_indexable = ${input.seoIndexable},
      updated_at = now()
    WHERE id = ${id}
    RETURNING id
  `;
  if (rows.length === 0) {
    throw new CatalogError("Product not found.", 404);
  }
}

export async function deleteProduct(id: string) {
  const sql = getSql();
  const deleted = await sql`
    DELETE FROM catalog_products WHERE id = ${id} RETURNING id
  `;
  if (deleted.length === 0) {
    throw new CatalogError("Product not found.", 404);
  }
}
