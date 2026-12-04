# Project Handoff Notes

Last updated: 2026-12-02

## Project goal

Build a real customer-facing restaurant equipment store where shoppers can browse a clear category hierarchy, search for products, and eventually purchase them. The storefront should be reliable, accessible, and discoverable by search engines such as Google and Bing.

## Work completed

### Project foundation

- Started from an empty workspace and scaffolded a Next.js App Router project using `create-next-app`.
- Selected Next.js (not NestJS) after clarifying the framework choice. Neon PostgreSQL is the catalog database, accessed through Next.js route handlers.
- Installed the current project dependencies. See `package.json` and `package-lock.json` for exact versions.
- Configured TypeScript, Tailwind CSS, ESLint, and the `src` directory.
- Installed `lucide-react` for icons.
- Replaced the generated demo with a catalog admin backed by Neon PostgreSQL.
- Added product and category management, including prices, descriptions, status, and parent categories.
- Added a password-protected admin session using environment-configured credentials.
- Added `database/schema.sql` with 200 original sample products priced at $500 or more across eight product families, plus a researched category hierarchy. Range, grill, fryer, meat-processing, and scale samples are assigned to specific child categories.
- Product cards show product-specific images only when a local authorized image path is supplied; repeated category images are cleared from seeded products.
- Added `/products/[productId]` detail pages with the full description, SKU, price, category breadcrumb, and cart/favorite actions.
- Updated catalog admin to accept a product-specific local image path under `/image/products/`.
- Added `.env.example` and Neon setup steps to `README.md`.
- Added default page title and description metadata.
- Added `npm run typecheck`.
- Added project documentation:
  - `README.md`: project overview and how to run it.
  - `docs/learning-guide.md`: beginner-friendly explanation of the starter code and files.
  - `docs/category-structure.md`: the researched category tree and navigation behavior.

### Verification

- `npm run lint` passed after the admin implementation.
- `npm run typecheck` passed after the production build.
- `npm run build` passed.
- Admin sign-in, protected API behavior, and Neon product/category create-update-delete operations were smoke-tested. Temporary test records were cleaned up; catalog counts returned to 11 categories and 5 products.

## Current state and limits

- The admin screen and Neon-backed product/category CRUD are implemented. They require `DATABASE_URL`, `ADMIN_PASSWORD`, and `ADMIN_SESSION_SECRET` in a local `.env`, plus running `database/schema.sql` in Neon.
- Product-specific image file uploads, customer accounts, checkout, and payment processing are not implemented. Add an authorized product image under `public/image/products/` and set its path in catalog admin. The sample products remain illustrative, not verified vendor product data.
- Admin sign-in uses a single shared password. Add account management and rate limiting before exposing the app publicly.
- No production deployment or domain has been configured.
- No sitemap, robots rules, canonical strategy, or product structured data has been implemented or tested.
- The category counts in the reference website are dynamic and can change. They are planning clues, not fixed requirements for our catalog.
- Do not assume the reference site's product descriptions, product data, images, or branding are to be copied. The research is about navigation and page structure.

## Research and decisions

- The user wants a structure inspired by WebstaurantStore, not a copy of its products.
- The top-level arrangement for the supplied categories is:
  - Restaurant Equipment → Cooking Equipment
  - Restaurant Equipment → Food Preparation Equipment
- The customer-facing hierarchy should use category landing pages where shoppers need another choice level, then product-listing pages for specific item families.
- The starter catalog uses original sample product data and existing local representative images. Do not copy reference-site product listings or images.
- “Shop N Categories” indicates a category landing page with child-category choices.
- “Shop N Products” indicates a product listing page. It can still show quick links or filters; those quick links are not necessarily separate indexable categories.
- The reference store's breadcrumb shows hierarchy. Its URLs may be flat category paths with an internal identifier rather than nesting every parent in the URL.
- Next.js was selected over NestJS for the application. Neon PostgreSQL is accessed from server-side route handlers, so credentials remain on the server.

## Next-session starting point

1. Read `README.md`, this file, `docs/learning-guide.md`, and `docs/category-structure.md`.
2. Confirm the store's name, target market, currency, shipping regions, product source, and initial product inventory.
3. Configure the Neon connection and admin secrets locally, then run `database/schema.sql` to apply the expanded category hierarchy and product-category mapping.
4. Add product-specific images that are authorized for use, and continue validating category navigation and product detail pages.
5. Decide how search, canonical URLs, and sitemap generation should fit the store's eventual product/category pages.
6. Validate actual rendered pages, links, metadata, structured data, sitemap, and robots behavior; do not treat a successful build as proof of SEO correctness.

## Important files

- `src/app/page.tsx`: current `/` route.
- `src/app/catalog-admin.tsx`: interactive catalog admin interface.
- `src/app/api/admin/`: password session and Neon catalog API.
- `src/lib/catalog-db.ts`: server-side Neon catalog queries.
- `database/schema.sql`: catalog tables and initial sample data.
- `src/app/layout.tsx`: shared HTML shell, font setup, and default metadata.
- `src/app/globals.css`: Tailwind import and global CSS variables.
- `next.config.ts`: framework configuration.
- `tsconfig.json`: TypeScript compiler settings and `@/*` import alias.
- `package.json`: commands and direct dependencies.
