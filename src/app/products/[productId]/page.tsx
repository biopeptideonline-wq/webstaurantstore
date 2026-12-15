import type { Metadata } from "next";
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatPrice } from "@/lib/format-price";
import type { CatalogCategory } from "@/lib/catalog-db";
import { readStorefrontCatalog } from "@/lib/storefront-data";
import { StoreProductActions, StoreProductWishlistAction } from "../../storefront-state";
import { StorefrontLayout } from "../../storefront";
import { absoluteSiteUrl, jsonLdString } from "@/lib/site-url";

type Props = {
  params: Promise<{ productId: string }>;
};

async function findActiveProduct(params: Props["params"]) {
  const { productId } = await params;
  const catalog = await readStorefrontCatalog();
  const product = catalog.products.find(
    (item) => item.id === productId && item.status === "Active",
  );
  return { ...catalog, product };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { product } = await findActiveProduct(params);
  if (!product) return { title: "Product not found", robots: { index: false, follow: false } };
  const canonical = `/products/${encodeURIComponent(product.id)}`;
  const title = product.seoTitle?.trim() || product.name;
  const description = product.seoDescription?.trim() || product.description || `View product details and current price for ${product.name}.`;
  const keywords = product.keywords
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
  return {
    title,
    description,
    keywords: keywords.length > 0 ? keywords : undefined,
    alternates: { canonical },
    robots: { index: product.seoIndexable, follow: true },
    openGraph: {
      title,
      description,
      url: absoluteSiteUrl(canonical),
      type: "website",
      images: product.imageUrl ? [absoluteSiteUrl(product.imageUrl)] : undefined,
    },
  };
}

export default function ProductPage({ params }: Props) {
  return (
    <StorefrontLayout>
      <Suspense fallback={<ProductPageLoading />}>
        <ProductPageContent params={params} />
      </Suspense>
    </StorefrontLayout>
  );
}

async function ProductPageContent({ params }: Props) {
  const { categories, product } = await findActiveProduct(params);
  if (!product) notFound();

  const category = categories.find((item) => item.id === product.categoryId);
  const breadcrumbs = category ? getBreadcrumbs(categories, category) : [];
  const canonical = absoluteSiteUrl(`/products/${encodeURIComponent(product.id)}`);
  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    "@id": `${canonical}#product`,
    name: product.name,
    description: product.description || undefined,
    additionalProperty: [
      ...product.features
        .split(/\r?\n/)
        .map((feature) => feature.trim())
        .filter(Boolean)
        .map((feature) => ({ "@type": "PropertyValue", name: "Feature", value: feature })),
      ...product.specifications.map((spec) => ({
        "@type": "PropertyValue",
        name: spec.name,
        value: spec.value,
      })),
    ],
    sku: product.sku,
    category: product.categoryName,
    image: product.imageUrl ? [absoluteSiteUrl(product.imageUrl)] : undefined,
    url: canonical,
    offers: {
      "@type": "Offer",
      url: canonical,
      priceCurrency: "USD",
      price: product.price.toFixed(2),
    },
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
      { "@type": "ListItem", position: breadcrumbs.length + 2, name: product.name, item: canonical },
    ],
  };

  return (
      <div className="store-content store-product-page">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(productJsonLd) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbJsonLd) }} />
        <nav className="store-breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">WebstaurantStore</Link>
          {breadcrumbs.map((item) => (
            <span className="store-breadcrumb-item" key={item.id}>
              <span aria-hidden="true">/</span>
              <Link href={`/categories/${encodeURIComponent(item.id)}`}>{item.name}</Link>
            </span>
          ))}
          <span className="store-breadcrumb-item">
            <span aria-hidden="true">/</span>
            <span aria-current="page">{product.name}</span>
          </span>
        </nav>

        <header className="store-product-title-block">
          <span className="store-product-category">{product.categoryName}</span>
          <h1>{product.name}</h1>
          <p className="store-product-sku">Item #: {product.sku}</p>
        </header>

        <article className="store-product-detail">
          {product.imageUrl ? (
            <div className="store-product-detail-image">
              <Image
                alt={product.name}
                fill
                priority
                sizes="(max-width: 760px) 100vw, 50vw"
                src={product.imageUrl}
              />
            </div>
          ) : (
            <div className="store-product-detail-placeholder">
              <span>Product photo not supplied</span>
            </div>
          )}
          <section className="store-product-purchase" aria-label="Purchase options">
            <p className="store-product-purchase-label">Price</p>
            <p className="store-product-detail-price">{formatPrice(product.price)}</p>
            <StoreProductActions product={product} />
            <StoreProductWishlistAction productId={product.id} />
          </section>
          <section className="store-product-description" aria-labelledby="product-description-heading">
            <h2 id="product-description-heading">Product overview</h2>
            <p>{product.description || "Product details coming soon."}</p>
            {product.features.split(/\r?\n/).some((feature) => feature.trim()) && (
              <div className="store-product-features">
                <h3>Features and benefits</h3>
                <ul>
                  {product.features.split(/\r?\n/).map((feature) => feature.trim()).filter(Boolean).map((feature, index) => (
                    <li key={`${index}-${feature}`}>{feature}</li>
                  ))}
                </ul>
              </div>
            )}
            {product.specifications.length > 0 && (
              <section className="store-product-specifications" aria-labelledby="product-specifications-heading">
                <h3 id="product-specifications-heading">Specs</h3>
                <dl>
                  {product.specifications.map((spec, index) => (
                    <div key={`${index}-${spec.name}`}>
                      <dt>{spec.name}</dt>
                      <dd>{spec.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}
            <dl className="store-product-key-details">
              <div><dt>Item number</dt><dd>{product.sku}</dd></div>
              <div><dt>Category</dt><dd>{product.categoryName}</dd></div>
            </dl>
          </section>
        </article>
      </div>
  );
}

function ProductPageLoading() {
  return <div className="store-content store-loading" aria-label="Loading product"><span /><span /></div>;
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
