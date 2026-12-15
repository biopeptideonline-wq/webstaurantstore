import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import {
  ArrowRight,
  Boxes,
  ChefHat,
  CookingPot,
  Search,
  Utensils,
} from "lucide-react";
import { readStorefrontCatalog, readStorefrontPage } from "@/lib/storefront-data";
import type { CatalogCategory, CatalogProduct } from "@/lib/catalog-db";
import type { StorefrontPageContent } from "@/lib/storefront-content-types";
import { StoreHeaderActions, StoreProductCard } from "./storefront-state";
import { StoreHeroCarousel } from "./store-hero-carousel";
import { absoluteSiteUrl, jsonLdString } from "@/lib/site-url";

type StorefrontProps = {
  children: React.ReactNode;
};

type CategoryPageParams = Promise<{ categoryId: string }>;

export function StorefrontLayout({ children }: StorefrontProps) {
  return (
    <div className="storefront-shell">
      <header className="store-header">
        <div className="store-container store-header-main">
          <Link className="store-header-brand" href="/" aria-label="WebstaurantStore home">
            <strong className="store-header-brand-name">
              <span>Webstaurant</span>
              <span className="store-header-brand-store">Store</span>
              <sup>®</sup>
            </strong>
          </Link>
          <form action="/search" className="store-search-form" method="get" role="search">
            <input
              aria-label="Search cooking and food preparation products"
              autoComplete="off"
              name="q"
              placeholder="Search cooking & food preparation equipment"
              type="search"
            />
            <button aria-label="Search" type="submit">
              <Search size={20} aria-hidden="true" />
            </button>
          </form>
          <StoreHeaderActions />
        </div>
          <Suspense fallback={<StoreNavigationLoading />}>
          <StoreNavigation />
        </Suspense>
      </header>
      <main>{children}</main>
      <footer className="store-footer">
        <div className="store-container store-footer-inner">
          <div className="store-footer-brand">
            <Link
              aria-label="WebstaurantStore home"
              className="store-footer-brand-logo"
              href="/"
            >
              <span aria-hidden="true" className="store-footer-brand-mark">
                <Image
                  alt=""
                  className="site-logo-image"
                  height={1048}
                  sizes="34px"
                  src="/image/logo/webstaurantstore.shop_logo.jpg"
                  width={1024}
                />
              </span>
              <strong className="store-footer-brand-name">
                <span>Webstaurant</span>
                <span className="store-footer-brand-store">Store</span>
                <sup>®</sup>
              </strong>
            </Link>
            <p>
              As the largest online restaurant supply store, we offer the best
              selection, best prices, and fast shipping to keep your business
              functioning at its best.
            </p>
          </div>
          <nav className="store-footer-column" aria-label="Services">
            <h2>Services</h2>
            <ul>
              <li><Link href="/categories/restaurant-equipment">All Equipment</Link></li>
              <li><Link href="/categories/cooking-equipment">Cooking Equipment</Link></li>
              <li><Link href="/categories/food-preparation-equipment">Food Preparation Equipment</Link></li>
            </ul>
          </nav>
          <nav className="store-footer-column" aria-label="Resources">
            <h2>Resources</h2>
            <ul>
              <li><Link href="/categories/restaurant-equipment">Product Catalog</Link></li>
              <li><Link href="/#best-sellers">Best Selling Products</Link></li>
              <li><a href="mailto:help@webstaurantstore.shop">help@webstaurantstore.shop</a></li>
              <li><a href="mailto:orders@webstaurantstore.shop">orders@webstaurantstore.shop</a></li>
            </ul>
          </nav>
          <nav className="store-footer-column" aria-label="About and policies">
            <h2>About</h2>
            <ul>
              <li><Link href="/about">About webstaurantstore.shop</Link></li>
              <li><Link href="/privacy-policy">Privacy Policy</Link></li>
              <li><Link href="/terms-of-use">Terms of Use</Link></li>
              <li><Link href="/returns-policy">Returns Policy</Link></li>
              <li><Link href="/payment-methods">Payment Methods</Link></li>
              <li><Link href="/refund-credit">Refund Credit</Link></li>
              <li><Link href="/shipping-policy">Shipping Policy</Link></li>
            </ul>
          </nav>
          <nav className="store-footer-column store-footer-quick" aria-label="Quick links">
            <h2>Quick Links</h2>
            <Link className="store-footer-button is-primary" href="/categories/restaurant-equipment">
              Browse Equipment
            </Link>
            <Link className="store-footer-button is-secondary" href="/track-order">
              Track my Order
            </Link>
          </nav>
        </div>
        <div className="store-footer-legal">
          <div className="store-container store-footer-legal-inner">
            <span>© 2026 The WEBstaurant Store, LLC - All Rights Reserved.</span>
            <nav aria-label="Legal policies">
              <Link href="https://www.webstaurantstore.com/policies.html">Terms of Sale</Link>
              <Link href="/privacy-policy">Privacy Policy</Link>
              <Link href="/terms-of-use">Terms of Use</Link>
              <Link href="/privacy-policy#US_Privacy_Rights">Do Not Sell or Share My Personal Information</Link>
            </nav>
          </div>
        </div>
      </footer>
    </div>
  );
}

function StoreNavigationLoading() {
  return (
    <nav className="store-nav" aria-label="Shop departments">
      <div className="store-container store-nav-inner">
        <span className="store-nav-placeholder">Browse equipment categories</span>
      </div>
    </nav>
  );
}

async function StoreNavigation() {
  const { categories } = await readStorefrontCatalog();
  const root =
    categories.find((category) => category.id === "restaurant-equipment") ??
    categories.find((category) => category.parentId === null);
  const departments = root
    ? categories.filter((category) => category.parentId === root.id)
    : categories.filter((category) => category.parentId === null);

  return (
    <nav className="store-nav" aria-label="Shop departments">
      <div className="store-container store-nav-inner">
        {root && (
          <StoreNavLink
            href={`/categories/${encodeURIComponent(root.id)}`}
            label="Restaurant Equipment"
            subcategories={departments}
          />
        )}
        {departments.map((category) => (
          <StoreNavLink
            href={`/categories/${encodeURIComponent(category.id)}`}
            key={category.id}
            label={category.name}
            subcategories={categories.filter((item) => item.parentId === category.id)}
          />
        ))}
      </div>
    </nav>
  );
}

function StoreNavLink({
  href,
  label,
  subcategories,
}: {
  href: string;
  label: string;
  subcategories: CatalogCategory[];
}) {
  return (
    <div className={`store-nav-item${subcategories.length ? " has-subcategories" : ""}`}>
      <Link href={href}>{label}</Link>
      {subcategories.length > 0 && (
        <div className="store-nav-dropdown">
          {subcategories.map((category) => (
            <Link
              href={`/categories/${encodeURIComponent(category.id)}`}
              key={category.id}
            >
              {category.name}
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export async function HomeCatalog() {
  const [{ categories, products }, pageContent] = await Promise.all([
    readStorefrontCatalog(),
    readStorefrontPage("home"),
  ]);
  if (pageContent) {
    const homepageContent = {
      ...pageContent,
      sections: pageContent.sections.map((section) =>
        section.type === "categories" && section.title.trim().toLocaleLowerCase() === "featured categories"
          ? { ...section, itemIds: section.itemIds.slice(0, 6) }
          : section,
      ),
    };
    return (
      <StorefrontContentSections
        categories={categories}
        pageContent={homepageContent}
        products={products}
      />
    );
  }
  const root =
    categories.find((category) => category.id === "restaurant-equipment") ??
    categories.find((category) => category.parentId === null);
  const departments = root
    ? categories.filter((category) => category.parentId === root.id)
    : categories.filter((category) => category.parentId === null);
  const activeProducts = products.filter((product) => product.status === "Active");
  const featuredDepartments = departments.filter((category) => getFeaturedDepartmentKey(category));
  const featuredDepartmentIds = new Set(featuredDepartments.map((category) => category.id));
  const featuredSubcategories = categories.filter(
    (category) =>
      category.parentId !== null &&
      featuredDepartmentIds.has(category.parentId),
  ).slice(0, 6);
  const featuredCategoryIds = new Set<string>();
  const addCategoryBranch = (categoryId: string) => {
    if (featuredCategoryIds.has(categoryId)) return;
    featuredCategoryIds.add(categoryId);
    categories
      .filter((category) => category.parentId === categoryId)
      .forEach((category) => addCategoryBranch(category.id));
  };
  featuredDepartments.forEach((category) => addCategoryBranch(category.id));
  const featuredProducts = activeProducts.filter((product) => featuredCategoryIds.has(product.categoryId));

  return (
    <>
      <section className="store-section" id="departments">
        <div className="store-section-heading">
          <div>
            <span className="store-eyebrow">COOKING &amp; FOOD PREPARATION</span>
            <h2>Featured Categories</h2>
          </div>
          <a className="store-text-link" href="#best-sellers">
            Shop featured products <ArrowRight size={16} aria-hidden="true" />
          </a>
        </div>
        {featuredSubcategories.length ? (
          <div className="store-featured-category-grid">
            {featuredSubcategories.map((category) => (
              <FeaturedCategoryCard
                category={category}
                departmentKey={
                  getFeaturedDepartmentKey(
                    featuredDepartments.find((department) => department.id === category.parentId)!,
                  )
                }
                key={category.id}
              />
            ))}
          </div>
        ) : (
          <CatalogEmptyState message="Departments will appear here as categories are added in the catalog admin." />
        )}
      </section>

      <section className="store-section store-products-section" id="best-sellers">
        <div className="store-section-heading">
          <div>
            <span className="store-eyebrow">POPULAR COOKING &amp; PREP</span>
            <h2>Best Selling Products</h2>
          </div>
        </div>
        {featuredProducts.length ? (
          <div className="store-product-grid">
            {featuredProducts.slice(0, 4).map((product) => (
              <ProductCard product={product} key={product.id} />
            ))}
          </div>
        ) : (
          <CatalogEmptyState message="Active cooking and food preparation products will appear here once they are added in the catalog admin." />
        )}
      </section>
    </>
  );
}

function StorefrontContentSections({
  categories,
  pageContent,
  products,
}: {
  categories: CatalogCategory[];
  pageContent: StorefrontPageContent;
  products: CatalogProduct[];
}) {
  const categoriesById = new Map(categories.map((category) => [category.id, category]));
  const productsById = new Map(products.map((product) => [product.id, product]));

  return (
    <>
      {pageContent.sections.filter((section) => section.enabled).map((section) => {
        if (section.type === "banner") {
          if (!section.promos.length) return null;
          return (
            <section className="store-section store-managed-banner-section" key={section.id}>
              {section.title && <h2 className="store-managed-section-title">{section.title}</h2>}
              <div className="store-managed-banner-track">
                {section.promos.map((banner) => (
                  <article className="store-managed-banner" key={banner.id}>
                    {banner.imageUrl && (
                      <Image
                        alt=""
                        className="store-managed-banner-image"
                        fill
                        sizes="(max-width: 700px) 100vw, 1220px"
                        src={banner.imageUrl}
                      />
                    )}
                    <div className="store-managed-banner-copy">
                      {banner.code && <span className="store-managed-code">{banner.code}</span>}
                      <h3>{banner.title}</h3>
                      {banner.subtitle && <p>{banner.subtitle}</p>}
                      {banner.linkLabel && banner.linkUrl && (
                        <Link className="store-primary-button" href={banner.linkUrl}>
                          {banner.linkLabel} <ArrowRight size={16} aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          );
        }

        if (section.type === "promotions") {
          const promotions = section.promos;
          if (!promotions.length) return null;
          return (
            <section className="store-section" key={section.id}>
              {section.title && <h2 className="store-managed-section-title">{section.title}</h2>}
              <div className="store-promotion-grid">
                {promotions.map((promo) => (
                  <article className="store-promotion-card" key={promo.id}>
                    {promo.imageUrl && (
                      <div className="store-promotion-image">
                        <Image alt="" fill sizes="(max-width: 700px) 100vw, 25vw" src={promo.imageUrl} />
                      </div>
                    )}
                    <div className="store-promotion-copy">
                      {promo.code && <span className="store-managed-code">Use code: {promo.code}</span>}
                      <h3>{promo.title}</h3>
                      {promo.subtitle && <p>{promo.subtitle}</p>}
                      {promo.linkLabel && promo.linkUrl && (
                        <Link className="store-text-link" href={promo.linkUrl}>{promo.linkLabel} <ArrowRight size={15} aria-hidden="true" /></Link>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            </section>
          );
        }

        if (section.type === "categories") {
          const selectedCategories = section.itemIds
            .map((id) => categoriesById.get(id))
            .filter((category): category is CatalogCategory => Boolean(category));
          if (!selectedCategories.length) return null;
          return (
            <section className="store-section" id={section.id} key={section.id}>
              {section.title && <h2 className="store-managed-section-title">{section.title}</h2>}
              <div className="store-featured-category-grid">
                {selectedCategories.map((category) => {
                  const department = category.parentId
                    ? categoriesById.get(category.parentId)
                    : undefined;
                  const departmentKey = department ? getFeaturedDepartmentKey(department) : null;
                  const image = section.itemImages?.[category.id] ??
                    category.imageUrl ??
                    FEATURED_CATEGORY_IMAGES[normalizeCategoryKey(category.name)] ??
                    (departmentKey === "cooking-equipment"
                      ? "/image/re-cooking-equipment.webp"
                      : "/image/food-preperation_final.webp");
                  return (
                    <Link
                      aria-label={`Shop ${category.name}`}
                      className="store-featured-category"
                      href={`/categories/${encodeURIComponent(category.id)}`}
                      key={category.id}
                    >
                      <Image alt="" className="store-featured-category-photo" fill sizes="(max-width: 700px) 50vw, 25vw" src={image} />
                      <span className="store-featured-category-name">{category.name}</span>
                    </Link>
                  );
                })}
              </div>
            </section>
          );
        }

        const selectedProducts = section.itemIds
          .map((id) => productsById.get(id))
          .filter((product): product is CatalogProduct => Boolean(product && product.status === "Active"));
        if (!selectedProducts.length) return null;
        return (
          <section className="store-section store-products-section" id={section.id} key={section.id}>
            {section.title && <h2 className="store-managed-section-title">{section.title}</h2>}
            <div className="store-product-grid">
              {selectedProducts.map((product) => <ProductCard key={product.id} product={product} />)}
            </div>
          </section>
        );
      })}
    </>
  );
}

export async function SearchCatalog({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[] }>;
}) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q.trim() : "";

  if (!query) {
    return (
      <div className="store-content store-search-page">
        <h1>Search products</h1>
        <p>Enter a product name, SKU, description, or category in the search bar above.</p>
      </div>
    );
  }

  const { products } = await readStorefrontCatalog();
  const normalizedQuery = query.toLocaleLowerCase();
  const results = products.filter(
    (product) =>
      product.status === "Active" &&
      [
        product.name,
        product.sku,
        product.description,
        product.categoryName,
        product.keywords,
      ].some((value) => value.toLocaleLowerCase().includes(normalizedQuery)),
  );

  return (
    <div className="store-content store-search-page">
      <nav className="store-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">WebstaurantStore</Link>
        <span className="store-breadcrumb-item">
          <span aria-hidden="true">/</span>
          <span aria-current="page">Search</span>
        </span>
      </nav>
      <header className="store-shopping-heading">
        <span className="store-eyebrow">CATALOG SEARCH</span>
        <h1>Search results</h1>
        <p>
          {results.length} {results.length === 1 ? "result" : "results"} for{" "}
          <strong>“{query}”</strong>
        </p>
      </header>
      {results.length ? (
        <div className="store-product-grid">
          {results.map((product) => (
            <ProductCard product={product} key={product.id} />
          ))}
        </div>
      ) : (
        <CatalogEmptyState message="No active products matched that search. Try another product name, SKU, or category." />
      )}
    </div>
  );
}

export async function CategoryCatalog({ params }: { params: CategoryPageParams }) {
  const { categoryId } = await params;
  const [{ categories, products }, pageContent] = await Promise.all([
    readStorefrontCatalog(),
    readStorefrontPage(categoryId),
  ]);
  const category = categories.find((item) => item.id === categoryId);
  if (!category) notFound();

  const children = categories.filter((item) => item.parentId === category.id);
  const activeProducts = products.filter(
    (product) => product.categoryId === category.id && product.status === "Active",
  );
  const productCounts = countBranchProducts(
    categories,
    products.filter((product) => product.status === "Active"),
  );
  const breadcrumbs = getBreadcrumbs(categories, category);
  const heroEyebrow = pageContent ? pageContent.hero.eyebrow : "SHOP THE CATALOG";
  const heroTitle = pageContent ? pageContent.hero.title : category.name;
  const heroDescription = pageContent ? pageContent.hero.description : category.description;
  const heroImages = pageContent
    ? pageContent.hero.images?.length
      ? pageContent.hero.images
      : pageContent.hero.imageUrl ? [pageContent.hero.imageUrl] : []
    : category.id === "cooking-equipment"
      ? ["/image/cooking-equipments%20bg%20image.jpg"]
      : category.id === "restaurant-equipment"
        ? ["/image/Restaurant%20Equipment%20bg%20image.jpg"]
        : category.id === "food-preparation-equipment"
          ? ["/image/food-preperation_final.webp"]
      : [];
  const visibleCategoryIds = pageContent
    ? pageContent.sections.filter((section) => section.enabled && section.type === "categories").flatMap((section) => section.itemIds)
    : children.map((item) => item.id);
  const visibleProductIds = pageContent
    ? pageContent.sections.filter((section) => section.enabled && (section.type === "featured-products" || section.type === "related-products")).flatMap((section) => section.itemIds)
    : children.length ? [] : activeProducts.map((item) => item.id);
  const visibleItems = [
    ...visibleCategoryIds.map((id) => {
      const item = categories.find((candidate) => candidate.id === id);
      return item ? { name: item.name, url: absoluteSiteUrl(`/categories/${encodeURIComponent(item.id)}`) } : null;
    }),
    ...visibleProductIds.map((id) => {
      const item = products.find((candidate) => candidate.id === id && candidate.status === "Active");
      return item ? { name: item.name, url: absoluteSiteUrl(`/products/${encodeURIComponent(item.id)}`) } : null;
    }),
  ].filter((item): item is { name: string; url: string } => Boolean(item));
  const categoryCanonical = absoluteSiteUrl(`/categories/${encodeURIComponent(category.id)}`);
  const categoryJsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    "@id": `${categoryCanonical}#collection`,
    name: category.name,
    description: category.description || undefined,
    url: categoryCanonical,
    mainEntity: visibleItems.length ? {
      "@type": "ItemList",
      itemListElement: visibleItems.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        url: item.url,
      })),
    } : undefined,
  };
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: absoluteSiteUrl("/") },
      ...breadcrumbs.map((item, index) => ({
        "@type": "ListItem",
        position: index + 2,
        name: item.name,
        item: absoluteSiteUrl(`/categories/${encodeURIComponent(item.id)}`),
      })),
    ],
  };

  return (
    <div className="store-content store-category-page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(categoryJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbJsonLd) }} />
      <nav className="store-breadcrumbs" aria-label="Breadcrumb">
        <Link href="/">WebstaurantStore</Link>
        {breadcrumbs.map((item, index) => (
          <span className="store-breadcrumb-item" key={item.id}>
            <span aria-hidden="true">/</span>
            {index === breadcrumbs.length - 1 ? (
              <span aria-current="page">{item.name}</span>
            ) : (
              <Link href={`/categories/${encodeURIComponent(item.id)}`}>{item.name}</Link>
            )}
          </span>
        ))}
      </nav>

      <StoreHeroCarousel
        as="header"
        className={`store-category-heading${heroImages.length ? " has-custom-image" : ""}${category.id === "restaurant-equipment" ? " is-restaurant-equipment" : ""}`}
        images={heroImages}
      >
        {heroEyebrow && <span className="store-eyebrow">{heroEyebrow}</span>}
        {heroTitle && <h1>{heroTitle}</h1>}
        {heroDescription && <p>{heroDescription}</p>}
        {pageContent?.hero.ctaLabel && pageContent.hero.ctaUrl && (
          <Link className="store-primary-button" href={pageContent.hero.ctaUrl}>
            {pageContent.hero.ctaLabel} <ArrowRight size={17} aria-hidden="true" />
          </Link>
        )}
      </StoreHeroCarousel>

      {pageContent ? (
        <StorefrontContentSections
          categories={categories}
          pageContent={pageContent}
          products={products}
        />
      ) : children.length > 0 && (
        <section className="store-section store-category-section">
          <div className="store-section-heading">
            <div>
              <span className="store-eyebrow">EXPLORE FURTHER</span>
              <h2>Shop categories</h2>
            </div>
          </div>
          <div className={usesCategoryDirectoryCards(category.id) ? "store-category-directory-grid" : "store-department-grid"}>
            {getOrderedCategoryChildren(category.id, children).map((child, index) => {
              const subcategories = categories.filter((item) => item.parentId === child.id);
              const categoryCount = subcategories.length;
              const productCount = productCounts.get(child.id) ?? 0;
              return usesCategoryDirectoryCards(category.id) ? (
                <CategoryDirectoryCard
                  category={child}
                  categoryCount={categoryCount}
                  productCount={productCount}
                  subcategories={subcategories}
                  key={child.id}
                />
              ) : (
                <CategoryCard
                  category={child}
                  categoryCount={categoryCount}
                  productCount={productCount}
                  key={child.id}
                  featured={index === 0}
                />
              );
            })}
          </div>
        </section>
      )}

      {!pageContent && activeProducts.length > 0 && (
        <section className="store-section store-category-section">
          <div className="store-section-heading">
            <div>
              <span className="store-eyebrow">AVAILABLE PRODUCTS</span>
              <h2>Products in {category.name}</h2>
            </div>
          </div>
          <div className="store-product-grid">
            {activeProducts.map((product) => (
              <ProductCard product={product} key={product.id} />
            ))}
          </div>
        </section>
      )}

      {!pageContent && children.length === 0 && activeProducts.length === 0 && (
        <CatalogEmptyState message="There are no active products in this category yet." />
      )}
    </div>
  );
}

export function CategoryCatalogLoading() {
  return (
    <div className="store-content store-loading" aria-label="Loading category">
      <span />
      <span />
      <span />
    </div>
  );
}

function CategoryCard({
  category,
  categoryCount,
  productCount,
  featured,
}: {
  category: CatalogCategory;
  categoryCount: number;
  productCount: number;
  featured: boolean;
}) {
  const departmentKey = getFeaturedDepartmentKey(category);
  const image = getCategoryImage(category, departmentKey);
  const Icon = departmentKey === "cooking-equipment"
    ? CookingPot
    : departmentKey === "food-preparation-equipment"
      ? ChefHat
      : categoryCount > 0
        ? Boxes
        : Utensils;

  return (
    <Link
      className={`store-category-card${featured ? " is-featured" : ""}${image ? " has-image" : ""}`}
      href={`/categories/${encodeURIComponent(category.id)}`}
    >
      {image ? (
        <span
          aria-hidden="true"
          className="store-category-photo"
          style={{ backgroundImage: `url("${image}")` }}
        />
      ) : (
        <span className="store-category-icon"><Icon size={25} strokeWidth={1.8} aria-hidden="true" /></span>
      )}
      <span className="store-category-card-content">
        <strong>{category.name}</strong>
        {category.description && <span className="store-category-description">{category.description}</span>}
        <span className="store-category-counts">
          {categoryCount > 0 && <span>{categoryCount} {categoryCount === 1 ? "category" : "categories"}</span>}
          {productCount > 0 && <span>{productCount} {productCount === 1 ? "product" : "products"}</span>}
          {categoryCount === 0 && productCount === 0 && <span>Explore category</span>}
        </span>
      </span>
      <ArrowRight className="store-category-arrow" size={18} aria-hidden="true" />
    </Link>
  );
}

function CategoryDirectoryCard({
  category,
  categoryCount,
  productCount,
  subcategories,
}: {
  category: CatalogCategory;
  categoryCount: number;
  productCount: number;
  subcategories: CatalogCategory[];
}) {
  const categoryHref = `/categories/${encodeURIComponent(category.id)}`;
  const image = getCategoryImage(category);
  const shopLabel = productCount > 0
    ? `Shop ${productCount} ${productCount === 1 ? "Product" : "Products"}`
    : categoryCount > 0
      ? `Browse ${categoryCount} ${categoryCount === 1 ? "Category" : "Categories"}`
      : "Explore Category";
  const visibleSubcategories = subcategories.slice(0, 3);

  return (
    <article className="store-category-directory-card">
      <Link aria-label={`Shop ${category.name}`} className="store-category-directory-image" href={categoryHref}>
        {image && (
          <Image
            alt=""
            fill
            sizes="(max-width: 560px) 100vw, (max-width: 900px) 50vw, (max-width: 1200px) 33vw, 25vw"
            src={image}
          />
        )}
        <span className="store-category-directory-image-cta">Shop {category.name}</span>
      </Link>
      <div className="store-category-directory-content">
        <h3><Link href={categoryHref}>{category.name}</Link></h3>
        <Link className="store-category-directory-shop-link" href={categoryHref}>
          {shopLabel} <ArrowRight size={14} aria-hidden="true" />
        </Link>
        {category.description && <p>{category.description}</p>}
        {subcategories.length > 0 && (
          <ul className="store-category-directory-subcategories">
            {visibleSubcategories.map((subcategory) => (
              <li key={subcategory.id}>
                <Link href={`/categories/${encodeURIComponent(subcategory.id)}`}>{subcategory.name}</Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </article>
  );
}

function usesCategoryDirectoryCards(categoryId: string) {
  return categoryId === "food-preparation-equipment" || categoryId === "cooking-equipment";
}

function getOrderedCategoryChildren(categoryId: string, children: CatalogCategory[]) {
  if (categoryId !== "food-preparation-equipment") return children;
  const preferredOrder = ["commercial-mixers", "commercial-blenders", "meat-processing", "cutters-and-slicers"];
  const rank = new Map(preferredOrder.map((id, index) => [id, index]));
  return [...children].sort((left, right) => {
    const leftRank = rank.get(left.id);
    const rightRank = rank.get(right.id);
    if (leftRank !== undefined || rightRank !== undefined) {
      return (leftRank ?? Number.MAX_SAFE_INTEGER) - (rightRank ?? Number.MAX_SAFE_INTEGER);
    }
    return left.name.localeCompare(right.name);
  });
}

const FEATURED_CATEGORY_IMAGES: Record<string, string> = {
  "cooking-equipment": "/image/cooking-equipments%20bg%20image.jpg",
  "restaurant-equipment": "/image/Restaurant%20Equipment%20bg%20image.jpg",
  "food-preparation-equipment": "/image/food-preperation_final.webp",
  "commercial-restaurant-ranges": "/image/cooking-equipment-restaurant-ranges.webp",
  "commercial-grills": "/image/cooking-equipment-commercial-grills.webp",
  "commercial-fryers": "/image/cooking-equipment-commercial-fryers.webp",
  "commercial-ovens": "/image/re-cooking-equipment.webp",
  "commercial-toasters": "/image/cooking-equipment-commercial-toasters.jpg",
  "steam-cooking-equipment": "/image/cooking-equipment-steam-cooking-epuipment.webp",
  "concession-equipment": "/image/cooking-equipment-concession-equipment.webp",
  "fryer-oil-filtration-equipment-and-supplies": "/image/cooking-equipment-fryer-filtration.webp",
  "commercial-exhaust-hoods": "/image/cooking_equipment_range_hoods.webp",
  "outdoor-cooking-equipment": "/image/cooking_equipment_outdoor_cooking.webp",
  "hot-dog-equipment": "/image/cooking_equipment_hot_dog_equipment.webp",
  "cooking-equipment-parts-and-accessories": "/image/cooking_equipment_parts_accessories.webp",
  "commercial-mixers": "/image/commercial-mixers.webp",
  "commercial-food-processors": "/image/foodprep-processors.webp",
  "commercial-blenders": "/image/foodprep-blenders.webp",
  "commercial-immersion-blenders": "/image/foodprep-immersion.webp",
  "dough-sheeters-rounders-and-dividers": "/image/food-preperation-Dough%20Sheeters%2C%20Rounders%20%26%20Dividers.webp",
  "commercial-juicers": "/image/food-preperation-Commercial%20Juicer.webp",
  "cutters-and-slicers": "/image/foodprep-cutters.webp",
  "food-prep-equipment-parts": "/image/foodprep-parts.webp",
  "meat-processing-equipment": "/image/food-preperration-meat-processing.webp",
  "vacuum-sealers": "/image/foodprep-vacuum.webp",
};

function getCategoryImage(category: CatalogCategory, departmentKey = getFeaturedDepartmentKey(category)) {
  if (category.imageUrl) return category.imageUrl;
  return FEATURED_CATEGORY_IMAGES[normalizeCategoryKey(category.name)] ??
    (category.parentId === "cooking-equipment" || departmentKey === "cooking-equipment"
      ? "/image/re-cooking-equipment.webp"
      : category.parentId === "food-preparation-equipment" || departmentKey === "food-preparation-equipment"
        ? "/image/food-preperation_final.webp"
        : null);
}

function FeaturedCategoryCard({
  category,
  departmentKey,
}: {
  category: CatalogCategory;
  departmentKey: string | null;
}) {
  const image =
    getCategoryImage(category, departmentKey) ??
    (departmentKey === "cooking-equipment"
      ? "/image/re-cooking-equipment.webp"
      : "/image/food-preperation_final.webp");

  return (
    <Link
      aria-label={`Shop ${category.name}`}
      className="store-featured-category"
      href={`/categories/${encodeURIComponent(category.id)}`}
    >
      <span
        aria-hidden="true"
        className="store-featured-category-photo"
        style={{ backgroundImage: `url("${image}")` }}
      />
      <span className="store-featured-category-name">{category.name}</span>
    </Link>
  );
}

function getFeaturedDepartmentKey(category: CatalogCategory) {
  const normalizedName = normalizeCategoryKey(category.name);
  const key = [category.id, normalizedName].find((value) =>
    ["cooking-equipment", "food-preparation-equipment"].includes(value),
  );
  return key ?? null;
}

function normalizeCategoryKey(name: string) {
  return name
    .trim()
    .toLocaleLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function ProductCard({ product }: { product: CatalogProduct }) {
  return <StoreProductCard product={product} />;
}

function CatalogEmptyState({ message }: { message: string }) {
  return (
    <div className="store-empty-state">
      <span><Boxes size={23} aria-hidden="true" /></span>
      <p>{message}</p>
    </div>
  );
}

function countBranchProducts(
  categories: CatalogCategory[],
  products: CatalogProduct[],
) {
  const parentById = new Map(categories.map((category) => [category.id, category.parentId]));
  const counts = new Map<string, number>();

  for (const product of products) {
    let categoryId: string | null = product.categoryId;
    const visited = new Set<string>();
    while (categoryId && !visited.has(categoryId)) {
      visited.add(categoryId);
      counts.set(categoryId, (counts.get(categoryId) ?? 0) + 1);
      categoryId = parentById.get(categoryId) ?? null;
    }
  }

  return counts;
}

function getBreadcrumbs(categories: CatalogCategory[], category: CatalogCategory) {
  const byId = new Map(categories.map((item) => [item.id, item]));
  const chain: CatalogCategory[] = [];
  const visited = new Set<string>();
  let current: CatalogCategory | undefined = category;

  while (current && !visited.has(current.id)) {
    visited.add(current.id);
    chain.unshift(current);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }

  return chain;
}

