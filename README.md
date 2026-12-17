# Restaurant Equipment Store

This repository contains a restaurant equipment and food-preparation storefront backed by a Neon catalog. Category cards use local department artwork; product cards only show product-specific photos when a licensed asset is supplied. Product cards link to detail pages with the full description, SKU, price, category breadcrumb, and cart/favorite actions. The four-column footer links to catalog sections and policy pages, which are marked unpublished until approved policy text is provided. The password-protected admin screen manages products, category hierarchy, storefront content, orders, policies, shipping prices, tax settings, and checkout payment methods.

## Technology

- Next.js App Router with React and TypeScript
- Tailwind CSS for styling
- Lucide React for icons
- Neon PostgreSQL through the Neon serverless driver
- ESLint for linting

The exact installed versions are recorded in `package.json` and `package-lock.json`.

## Configure Neon and the admin

1. In the Neon Console, open your project and select **Connect**. Choose the branch, compute, database, and role; leave connection pooling enabled and copy the PostgreSQL connection string. Do not use the Neon Data API URL as `DATABASE_URL`.
2. Set `DATABASE_URL`, `ADMIN_PASSWORD`, and `ADMIN_SESSION_SECRET` in your local `.env` file. Keep these values private; `.env` is ignored by Git. `.env.example` shows the expected format.
3. Run [`database/schema.sql`](database/schema.sql) in the Neon SQL Editor to create or update the catalog, storefront content, order, and payment-method settings tables and category hierarchy. The product catalog starts empty; the script removes only the generated sample product IDs and keeps the categories. Add your own products through the admin catalog.
4. Restart the dev server with `npm run dev`, then sign in at [http://localhost:3000/admin](http://localhost:3000/admin) using `ADMIN_PASSWORD`.

The admin API talks to Neon from server-side Next.js route handlers. Admin sessions use an HTTP-only, signed cookie. Product and storefront image fields support JPEG, PNG, WebP, AVIF, and GIF uploads up to 12 MB. Uploaded files are written under `public/uploads/`; page settings are stored in Neon. The uploads directory must use persistent storage in production deployments.

To enable Tawk.to live chat, set `NEXT_PUBLIC_TAWK_TO_PROPERTY_ID` and `NEXT_PUBLIC_TAWK_TO_WIDGET_ID` in `.env` using the IDs from the Tawk.to embed URL. These widget IDs are public and will be included in the browser script URL; do not use secret API keys for them. Restart the dev server after changing `.env`, and set the same variables in your production deployment before building.

Order emails use Zoho SMTP. Create and verify the `orders@webstaurantstore.shop` mailbox in Zoho Mail, add the DNS records Zoho provides for domain verification, MX, SPF, and DKIM, then set the Zoho variables shown in `.env.example`. Use a Zoho app password for `ZOHO_SMTP_APP_PASSWORD`; never expose it with a `NEXT_PUBLIC_` prefix. Add the same server-only variables to the Vercel project environment before deploying. Checkout sends a confirmation to the customer and a full order alert to `ZOHO_ORDER_NOTIFICATION_EMAIL`. Orders are still saved if email delivery is unavailable, and checkout displays a warning.

This is a single-admin starting point, not a complete production WordPress replacement. Add robust account management, rate limiting, backups, and deployment-specific security review before exposing it publicly.

## Run the project

Use Node.js 20.9 or newer and npm.

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) for the storefront or [http://localhost:3000/admin](http://localhost:3000/admin) for catalog management.

Useful checks:

```bash
npm run lint
npm run typecheck
npm run build
```

## Project map

```text
.
├── docs/
│   ├── category-structure.md
│   └── learning-guide.md
├── public/                 Static files served from the site root
├── src/
│   ├── app/
│   │   ├── favicon.ico
│   │   ├── api/admin/      Admin session and Neon catalog API
│   │   ├── admin/          Password-protected catalog dashboard
│   │   ├── cart/           Browser-local shopping cart
│   │   ├── categories/     Dynamic category landing and product listings
│   │   ├── favorites/      Browser-local saved products
│   │   ├── products/       Product detail pages
│   │   ├── search/         Product search results
│   │   ├── policy-page.tsx Shared unpublished-policy placeholder
│   │   ├── catalog-admin.tsx Interactive catalog dashboard
│   │   ├── globals.css     Global styles and Tailwind import
│   │   ├── layout.tsx      Shared page layout and SEO metadata
│   │   ├── page.tsx        Storefront home page
│   │   ├── shopping-pages.tsx Cart and favorites content
│   │   ├── storefront-state.tsx Browser-local cart/favorites state
│   │   └── storefront.tsx  Navigation, search, categories, and product cards
│   └── lib/
│       └── format-price.ts Shared USD price formatting
├── public/image/           Local hero and department images
├── database/
│   └── schema.sql          Neon catalog schema and starter catalog
├── package.json            Dependencies and project commands
├── package-lock.json       Exact npm dependency resolution
├── next.config.ts          Next.js configuration
├── tsconfig.json           TypeScript configuration
└── eslint.config.mjs       ESLint configuration
```

See [the beginner learning guide](docs/learning-guide.md) for a plain-language explanation of these files and [the category structure](docs/category-structure.md) for the researched navigation plan.

## SEO and crawling status

The storefront renders category and active product listings from Neon. Search filters active products, and cart and favorites are saved in the current browser only. Guest checkout records an order request and preferred payment method; payment is not processed or collected on the site. In the admin Payments section, admins configure Standard and Express shipping prices, a flat tax percentage, whether tax is included in prices or added at checkout, and payment methods. Customers choose shipping at checkout and see a calculated total. Checkout remains disabled until shipping and tax settings are saved. Tax applies to items and shipping, and the same configured rate is applied to all destinations; configure rates appropriate for the store before accepting orders. Existing orders retain their recorded shipping and tax breakdown. No customer accounts are implemented.
