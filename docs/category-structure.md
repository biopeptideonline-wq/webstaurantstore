# Restaurant Equipment Category Structure

This document records the navigation hierarchy researched for the store. The main Cooking Equipment and Food Preparation Equipment departments and the captured subcategory names are now seeded by `database/schema.sql`. The reference site's counts are not copied; storefront category counts are computed from the local catalog.

## How to read the tree

- **Category landing page**: contains links to more specific categories.
- **Product listing**: opens a page with products, filters, and sorting.
- **“Shop N Categories”** and **“Shop N Products”** are labels from the reference site. The counts can change as inventory and catalog structure change.
- A page may include helpful shortcuts that are filters on the same listing, rather than distinct category pages.

## Main hierarchy

```text
Restaurant Equipment
├── Cooking Equipment
│   ├── Commercial Restaurant Ranges — 11 categories
│   ├── Commercial Grills — 9 categories
│   ├── Commercial Fryers — 14 categories
│   ├── Commercial Ovens — 17 categories
│   ├── Commercial Toasters — 114 products → product listing
│   ├── Steam Cooking Equipment — 4 categories
│   ├── Concession Equipment — 12 categories
│   ├── Fryer Oil Filtration Equipment and Supplies — 5 categories
│   ├── Commercial Exhaust Hoods — 9 categories
│   ├── Outdoor Cooking Equipment — 10 categories
│   ├── Hot Dog Equipment — 6 categories
│   └── Cooking Equipment Parts and Accessories — 24 categories
│
└── Food Preparation Equipment
    ├── Commercial Mixers — 169 products → product listing
    ├── Commercial Blenders — 165 products* → product listing
    ├── Meat Processing Equipment — 13 categories
    ├── Cutters & Slicers — 318 products → product listing
    ├── Vacuum Sealers — 84 products* → product listing
    ├── Commercial Food Processors — 153 products → product listing
    ├── Commercial Scales — 6 categories
    ├── Commercial Immersion Blenders — 89 products → product listing
    ├── Dough Sheeters, Rounders & Dividers — 94 products → product listing
    ├── Commercial Juicers — 90 products → product listing
    ├── Commercial Can Openers — 78 products → product listing
    └── Food Prep Equipment Parts — 30 categories*
```

The two major sections are siblings under Restaurant Equipment. Food Preparation Equipment is not nested under Cooking Equipment.

## Categories with more category choices

The following child names were visible on the reference pages. The lists below are confirmed examples and may not include every child in the displayed category count.

### Commercial Restaurant Ranges — 11 categories

Visible category links included:

- Commercial Gas Ranges — 584 products
- Countertop Gas Ranges — 100 products
- Countertop Induction Burners and Induction Cookers — 252 products
- Electric Burners and Hot Plates
- Portable Gas Ranges
- Mongolian BBQ Ranges
- Range Parts and Accessories
- Commercial Electric Ranges — 82 products
- Stock Pot Ranges and Burners — 22 products
- Wok Burners and Wok Ranges — 24 products

The user's supplied link identifies the electric-burner category as “Electric Burners and Hot Plates.”

### Meat Processing Equipment — 13 categories

The landing page showed or linked to these equipment types:

- Meat Choppers and Meat Grinders
- Meat Slicers
- Meat and Bone Saws
- Meat Mixers and Sausage Mixers
- Meat Curing Chambers
- Meat and Hamburger Presses
- Buffalo Choppers
- Jerky Slicers
- Seafood Preparation Appliances
- Food Dehydrators
- Sausage Stuffers and Casings
- Commercial Meat Tenderizers and Marinators
- Meat-processing parts, attachments, and accessories

Some of these links may lead to a filter within another product listing rather than a unique category URL. Preserve that distinction when building the catalog.

### Commercial Scales — 6 categories

- Portion Scales
- Legal for Trade Scales
- Baker's Dough Scales
- Hanging Scales
- Pizza Scales
- Scale Parts and Accessories

### Food Prep Equipment Parts — 30 categories

The page grouped parts by the equipment they fit. Visible category names included:

- Fruit and Vegetable Slicer Parts and Blades
- Food Processor Parts, Accessories, and Blades
- French Fry Cutter Replacement Parts and Accessories
- Mixer Parts and Accessories
- Immersion Blender Parts and Accessories
- Can Opener Parts
- Dough Prep Equipment Parts and Accessories
- Vacuum Packaging Machine Parts and Accessories
- Salad Spinner Parts and Accessories
- Cheese Cutter Parts and Accessories
- Mandoline Parts and Accessories
- Commercial Peeler Parts and Accessories
- Meat Grinder Parts, Attachments, and Accessories
- Food Mill Parts and Accessories
- Meat Curing and Food Dehydrator Parts
- Meat Slicer Parts and Accessories
- Juicer Parts and Accessories
- Candy Slicer Parts and Accessories
- Bread Slicer Parts and Accessories
- Spice Grinder Parts and Accessories
- Blender Parts and Accessories
- Meat Tenderizer and Marinator Parts and Accessories
- Meat and Bone Saw Blades and Accessories
- Breading Machine Parts and Accessories
- Hamburger / Patty Press Parts and Accessories

The reference page reported 30 categories when first reviewed; 25 names were captured in the visible page content. The remaining names should be verified before building this list as a complete menu.

## Product-listing pages and shortcut examples

These are examples of the reference site's pattern. A shortcut marked as a **filter** changes the current product results; a **separate category** has its own category destination.

| Parent listing | Examples of shortcuts |
| --- | --- |
| Commercial Mixers | Dough Mixers (separate category); Countertop Mixers and Floor Mixers (filters) |
| Commercial Blenders | Bar Blending (filter); Blender Jars (separate category) |
| Cutters & Slicers | Commercial French Fry Cutters (separate category); Dicers, Wedgers, and Tomato Slicers (filters) |
| Vacuum Sealers | Chamber and External Strip (filters); Vacuum Sealer Bags (separate category) |
| Commercial Food Processors | Continuous Feed Processors and Buffalo Choppers (filters); Attachments (separate category) |
| Commercial Scales | Portion, pizza, and baker's dough scale destinations; other scale categories are on the landing page |
| Commercial Immersion Blenders | Heavy-Duty and Variable Speeds (filters) |
| Dough Sheeters, Rounders & Dividers | Dough Dividers, Dough Moulders / Rounders, and Countertop Models (filters) |
| Commercial Juicers | Citrus, Wheatgrass, and Countertop Models (filters); Manual Juicers (separate category) |
| Commercial Can Openers | Handheld Can Openers and Can Crushers (separate categories); Crown Punch and Electric (filters) |

## Breadcrumbs and URLs

The reference breadcrumb in the supplied example is:

```text
Restaurant Equipment
→ Cooking Equipment
→ Commercial Restaurant Ranges
→ Commercial Gas Ranges
```

That breadcrumb communicates the parent-child route even though the reference site's category URL is not nested through every parent. For our site, category relationships should be stored explicitly and breadcrumbs generated from those relationships. URL format is a separate decision; do not assume a nested URL is required just because the breadcrumb is nested.

## Count notes

- The counts in the main hierarchy mostly reproduce the user's supplied list.
- `*` On 2026-12-02, the live Food Preparation Equipment page showed 164 Commercial Blenders, 80 Vacuum Sealers, and 29 categories for Food Prep Equipment Parts. Earlier user-supplied counts were 165, 84, and 30.
- Product and category totals are dynamic. Display counts should come from current catalog data rather than being hard-coded.
- Cooking Equipment counts and examples were checked earlier than the Food Preparation page; re-check the live reference before finalizing implementation.

## SEO and navigation guidance for the future build

- Use real links for navigation so people and crawlers can follow the category hierarchy.
- Give each useful category landing page a clear heading, unique title/description, breadcrumb, and links to its child categories.
- Product listing pages should provide crawlable product links and useful, accessible filters.
- Decide which filter combinations deserve their own indexable landing pages. Do not automatically create indexable URLs for every filter combination.
- Add and test canonical metadata, sitemap, robots rules, structured data, and pagination behavior as part of implementation. None of these are implemented by this document.

## Reference pages

- [Restaurant Equipment](https://www.webstaurantstore.com/restaurant-equipment.html)
- [Cooking Equipment](https://www.webstaurantstore.com/cooking-equipment.html)
- [Commercial Restaurant Ranges](https://www.webstaurantstore.com/15037/commercial-restaurant-ranges.html)
- [Food Preparation Equipment](https://www.webstaurantstore.com/food-preparation.html)
- [Meat Processing Equipment](https://www.webstaurantstore.com/14205/meat-processing-equipment.html)
- [Commercial Scales](https://www.webstaurantstore.com/55497/commercial-scales.html)
- [Food Preparation Equipment Parts](https://www.webstaurantstore.com/46369/food-preparation-equipment-parts.html)
