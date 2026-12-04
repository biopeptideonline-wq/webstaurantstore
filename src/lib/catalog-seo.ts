import type { CatalogCategory, CatalogProduct } from "./catalog-db";

export function categoryHasActiveInventory(
  categoryId: string,
  categories: CatalogCategory[],
  products: CatalogProduct[],
) {
  const branchIds = new Set([categoryId]);
  let changed = true;
  while (changed) {
    changed = false;
    for (const category of categories) {
      if (category.parentId && branchIds.has(category.parentId) && !branchIds.has(category.id)) {
        branchIds.add(category.id);
        changed = true;
      }
    }
  }
  return products.some((product) => product.status === "Active" && branchIds.has(product.categoryId));
}
