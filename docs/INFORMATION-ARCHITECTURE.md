# Store information architecture

## Business and search intent

The site is a US-dollar restaurant equipment and foodservice supplies catalog. Commercial users browse a hierarchical equipment taxonomy, compare product details and prices, then add products to a cart. Important search intents are product discovery, equipment category research, and product purchase.

## URL hierarchy

- `/` — store homepage and featured catalog entry points.
- `/categories/{categoryId}` — one category or subcategory. The stable category ID is the URL key; nesting is expressed through breadcrumbs and internal links.
- `/products/{productId}` — one active catalog product.
- `/search?q=...` — internal utility search, not an index landing page.
- `/terms-of-use`, `/privacy-policy`, `/returns-policy`, `/payment-methods`, `/refund-credit`, and `/shipping-policy` — customer policy and payment information pages maintained from the admin Policies section.
- `/cart`, `/favorites`, and `/admin` — utility/private pages, not search landing pages.

## Canonical and URL rules

- Product and category IDs remain stable URL identifiers; SEO titles do not change URLs.
- Public indexable product/category pages use a self-referencing canonical on the configured site origin.
- Do not create indexable variants for filters, sorting, or internal search parameters.
- Configure `NEXT_PUBLIC_SITE_URL` to the final HTTPS production origin before launch. The code fallback is the project hostname.
- If an established ID URL must change, preserve the old URL with a permanent redirect.

## Indexing policy

- Homepage is indexable.
- Active products are indexable when their admin SEO setting allows it.
- Categories are indexable when their admin SEO setting allows it and they contain direct active products or child categories.
- Draft products, empty categories, internal search, cart, favorites, and admin routes are not intended as search landing pages.
- Robots.txt guides crawling but is not access control; admin and API access remain protected by authentication.

## Taxonomy and internal links

- Categories represent the actual equipment taxonomy; child categories use `parentId`.
- Product pages link back through their category breadcrumb.
- Category pages link to child categories, or to direct active products when the category is a leaf.
- Homepage and category sections provide additional catalog discovery paths.
- Avoid adding keyword-only categories or duplicate URLs for the same entity.

## Structured data

- Product pages describe the visible catalog product with `Product`, `Offer` (current catalog price and USD), and `BreadcrumbList` JSON-LD.
- Category pages describe visible category and linked inventory with `CollectionPage`, `ItemList`, and `BreadcrumbList` JSON-LD.
- No reviews, ratings, inventory availability, manufacturer brand, or identifiers beyond the real SKU are fabricated.
