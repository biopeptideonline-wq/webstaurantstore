CREATE TABLE IF NOT EXISTS catalog_categories (
  id text PRIMARY KEY,
  name text NOT NULL,
  description text NOT NULL DEFAULT '',
  image_url text,
  parent_id text REFERENCES catalog_categories(id) ON DELETE RESTRICT,
  seo_title text,
  seo_description text,
  seo_indexable boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT catalog_categories_not_own_parent CHECK (id <> parent_id)
);

CREATE INDEX IF NOT EXISTS catalog_categories_parent_id_idx
  ON catalog_categories(parent_id);

CREATE TABLE IF NOT EXISTS catalog_products (
  id text PRIMARY KEY,
  name text NOT NULL,
  sku text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  features text NOT NULL DEFAULT '',
  specifications jsonb NOT NULL DEFAULT '[]'::jsonb,
  price numeric(12, 2) NOT NULL CHECK (price >= 0),
  image_url text,
  keywords text NOT NULL DEFAULT '',
  seo_title text,
  seo_description text,
  seo_indexable boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'Active'
    CHECK (status IN ('Active', 'Draft')),
  category_id text NOT NULL
    REFERENCES catalog_categories(id) ON DELETE RESTRICT,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE catalog_categories
  ADD COLUMN IF NOT EXISTS image_url text;

ALTER TABLE catalog_products
  ADD COLUMN IF NOT EXISTS image_url text;

ALTER TABLE catalog_products
  ADD COLUMN IF NOT EXISTS keywords text NOT NULL DEFAULT '';

ALTER TABLE catalog_products
  ADD COLUMN IF NOT EXISTS features text NOT NULL DEFAULT '';

ALTER TABLE catalog_products
  ADD COLUMN IF NOT EXISTS specifications jsonb NOT NULL DEFAULT '[]'::jsonb;

CREATE INDEX IF NOT EXISTS catalog_products_category_id_idx
  ON catalog_products(category_id);

CREATE INDEX IF NOT EXISTS catalog_products_created_at_idx
  ON catalog_products(created_at DESC);

CREATE TABLE IF NOT EXISTS storefront_page_content (
  page_key text PRIMARY KEY,
  content jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS customer_orders (
  order_number text PRIMARY KEY,
  email text NOT NULL,
  status text NOT NULL DEFAULT 'Order received',
  payment_method text NOT NULL DEFAULT 'not-selected',
  payment_method_label text NOT NULL DEFAULT 'Payment method',
  payment_received boolean NOT NULL DEFAULT false,
  shipping_method text NOT NULL DEFAULT 'standard',
  shipping_cost numeric(12, 2) NOT NULL DEFAULT 0,
  tax_rate_percent numeric(5, 2) NOT NULL DEFAULT 0,
  tax_price_mode text NOT NULL DEFAULT 'excluded',
  tax_amount numeric(12, 2) NOT NULL DEFAULT 0,
  total numeric(12, 2) NOT NULL DEFAULT 0,
  pricing_calculated boolean NOT NULL DEFAULT false,
  tracking_number text,
  items jsonb NOT NULL,
  subtotal numeric(12, 2) NOT NULL,
  shipping_address jsonb NOT NULL,
  billing_address jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE customer_orders
  ADD COLUMN IF NOT EXISTS payment_received boolean NOT NULL DEFAULT false;
ALTER TABLE customer_orders
  ADD COLUMN IF NOT EXISTS shipping_method text NOT NULL DEFAULT 'standard';
ALTER TABLE customer_orders
  ADD COLUMN IF NOT EXISTS shipping_cost numeric(12, 2) NOT NULL DEFAULT 0;
ALTER TABLE customer_orders
  ADD COLUMN IF NOT EXISTS tax_rate_percent numeric(5, 2) NOT NULL DEFAULT 0;
ALTER TABLE customer_orders
  ADD COLUMN IF NOT EXISTS tax_price_mode text NOT NULL DEFAULT 'excluded';
ALTER TABLE customer_orders
  ADD COLUMN IF NOT EXISTS tax_amount numeric(12, 2) NOT NULL DEFAULT 0;
ALTER TABLE customer_orders
  ADD COLUMN IF NOT EXISTS total numeric(12, 2) NOT NULL DEFAULT 0;
ALTER TABLE customer_orders
  ADD COLUMN IF NOT EXISTS pricing_calculated boolean NOT NULL DEFAULT false;

UPDATE customer_orders
SET total = subtotal + shipping_cost + tax_amount
WHERE total = 0 AND subtotal + shipping_cost + tax_amount > 0;

CREATE TABLE IF NOT EXISTS store_payment_method_config (
  config_key text PRIMARY KEY,
  methods jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS store_checkout_settings (
  config_key text PRIMARY KEY,
  settings jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS store_policies (
  policy_id text PRIMARY KEY,
  title text NOT NULL,
  updated_label text NOT NULL DEFAULT '',
  content text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

INSERT INTO catalog_categories (id, name, description, parent_id)
VALUES
  ('restaurant-equipment', 'Restaurant Equipment', 'Commercial equipment for professional kitchens.', NULL),
  ('cooking-equipment', 'Cooking Equipment', 'Ranges, grills, fryers, and other commercial cooking equipment.', 'restaurant-equipment'),
  ('food-preparation-equipment', 'Food Preparation Equipment', 'Commercial equipment for preparing ingredients and food.', 'restaurant-equipment'),
  ('commercial-ranges', 'Commercial Restaurant Ranges', 'Commercial ranges and burners for busy kitchens.', 'cooking-equipment'),
  ('commercial-grills', 'Commercial Grills', 'Griddles and grills for commercial foodservice.', 'cooking-equipment'),
  ('commercial-fryers', 'Commercial Fryers', 'Commercial fryers and related equipment.', 'cooking-equipment'),
  ('commercial-mixers', 'Commercial Mixers', 'Countertop and floor mixers for commercial kitchens.', 'food-preparation-equipment'),
  ('commercial-blenders', 'Commercial Blenders', 'Commercial blenders and blending equipment.', 'food-preparation-equipment'),
  ('cutters-and-slicers', 'Cutters & Slicers', 'Equipment for slicing, dicing, and cutting ingredients.', 'food-preparation-equipment'),
  ('meat-processing', 'Meat Processing Equipment', 'Commercial equipment for preparing and processing meat.', 'food-preparation-equipment'),
  ('commercial-scales', 'Commercial Scales', 'Portion, baking, and trade scales for foodservice.', 'food-preparation-equipment')
ON CONFLICT (id) DO NOTHING;

INSERT INTO catalog_categories (id, name, description, parent_id)
VALUES
  ('commercial-ovens', 'Commercial Ovens', 'Commercial ovens for baking, roasting, and high-volume cooking.', 'cooking-equipment'),
  ('commercial-toasters', 'Commercial Toasters', 'Commercial toasters and conveyor toasters for foodservice.', 'cooking-equipment'),
  ('steam-cooking-equipment', 'Steam Cooking Equipment', 'Commercial steamers and steam cooking equipment.', 'cooking-equipment'),
  ('concession-equipment', 'Concession Equipment', 'Cooking equipment for concession stands and foodservice venues.', 'cooking-equipment'),
  ('fryer-oil-filtration-equipment-and-supplies', 'Fryer Oil Filtration Equipment and Supplies', 'Equipment and supplies for filtering and maintaining fryer oil.', 'cooking-equipment'),
  ('commercial-exhaust-hoods', 'Commercial Exhaust Hoods', 'Commercial exhaust hoods and ventilation equipment.', 'cooking-equipment'),
  ('outdoor-cooking-equipment', 'Outdoor Cooking Equipment', 'Commercial outdoor grills and cooking equipment.', 'cooking-equipment'),
  ('hot-dog-equipment', 'Hot Dog Equipment', 'Commercial hot dog steamers, rollers, and related equipment.', 'cooking-equipment'),
  ('cooking-equipment-parts-and-accessories', 'Cooking Equipment Parts and Accessories', 'Replacement parts and accessories for commercial cooking equipment.', 'cooking-equipment'),
  ('vacuum-sealers', 'Vacuum Sealers', 'Commercial vacuum packaging machines and sealers.', 'food-preparation-equipment'),
  ('commercial-food-processors', 'Commercial Food Processors', 'Commercial food processors and food preparation machines.', 'food-preparation-equipment'),
  ('commercial-immersion-blenders', 'Commercial Immersion Blenders', 'Commercial immersion blenders for blending and pureeing.', 'food-preparation-equipment'),
  ('dough-sheeters-rounders-dividers', 'Dough Sheeters, Rounders & Dividers', 'Equipment for sheeting, rounding, and dividing dough.', 'food-preparation-equipment'),
  ('commercial-juicers', 'Commercial Juicers', 'Commercial juicers for citrus, produce, and beverage service.', 'food-preparation-equipment'),
  ('commercial-can-openers', 'Commercial Can Openers', 'Commercial manual and electric can openers.', 'food-preparation-equipment'),
  ('food-prep-equipment-parts', 'Food Prep Equipment Parts', 'Replacement parts and accessories for food preparation equipment.', 'food-preparation-equipment'),
  ('commercial-gas-ranges', 'Commercial Gas Ranges', 'Commercial gas ranges for professional kitchens.', 'commercial-ranges'),
  ('countertop-gas-ranges', 'Countertop Gas Ranges', 'Compact gas ranges for countertop cooking.', 'commercial-ranges'),
  ('countertop-induction-ranges', 'Countertop Induction Burners and Induction Cookers', 'Countertop induction burners and cookers.', 'commercial-ranges'),
  ('electric-burners-hot-plates', 'Electric Burners and Hot Plates', 'Countertop electric burners and hot plates for commercial kitchens.', 'commercial-ranges'),
  ('portable-gas-ranges', 'Portable Gas Ranges', 'Portable gas ranges for flexible cooking setups.', 'commercial-ranges'),
  ('mongolian-bbq-ranges', 'Mongolian BBQ Ranges', 'Commercial ranges for Mongolian barbecue service.', 'commercial-ranges'),
  ('range-parts-accessories', 'Range Parts and Accessories', 'Replacement parts and accessories for commercial ranges.', 'commercial-ranges'),
  ('commercial-electric-ranges', 'Commercial Electric Ranges', 'Commercial electric ranges for professional kitchens.', 'commercial-ranges'),
  ('stock-pot-ranges', 'Stock Pot Ranges and Burners', 'Heavy-duty ranges and burners for stock pots.', 'commercial-ranges'),
  ('wok-burners-ranges', 'Wok Burners and Wok Ranges', 'Commercial wok burners and ranges.', 'commercial-ranges'),
  ('griddles', 'Commercial Griddles', 'Commercial gas and electric griddles.', 'commercial-grills'),
  ('charbroilers', 'Commercial Charbroilers', 'Commercial charbroilers for grilling over high heat.', 'commercial-grills'),
  ('outdoor-grills', 'Outdoor Grills', 'Commercial grills designed for outdoor cooking.', 'commercial-grills'),
  ('panini-grills', 'Panini Grills', 'Commercial panini presses and grills.', 'commercial-grills'),
  ('outdoor-griddles', 'Outdoor Griddles', 'Commercial griddles designed for outdoor cooking.', 'commercial-grills'),
  ('teppanyaki-griddles', 'Teppanyaki Griddles', 'Commercial teppanyaki-style griddles.', 'commercial-grills'),
  ('tortilla-presses-and-grills', 'Tortilla Presses and Grills', 'Equipment for pressing and grilling tortillas.', 'commercial-grills'),
  ('charbroiler-parts-accessories', 'Charbroiler Parts and Accessories', 'Replacement parts and accessories for commercial charbroilers.', 'commercial-grills'),
  ('griddle-parts-accessories', 'Griddle Parts and Accessories', 'Replacement parts and accessories for commercial griddles.', 'commercial-grills'),
  ('commercial-gas-fryers', 'Commercial Gas Fryers', 'Commercial gas floor fryers for high-volume service.', 'commercial-fryers'),
  ('commercial-electric-fryers', 'Commercial Electric Fryers', 'Commercial electric fryers for professional kitchens.', 'commercial-fryers'),
  ('ventless-countertop-fryers', 'Ventless Countertop Fryers', 'Ventless fryers for kitchens without a traditional hood.', 'commercial-fryers'),
  ('specialty-fryers', 'Specialty Fryers', 'Specialty commercial fryers for focused menu applications.', 'commercial-fryers'),
  ('fryer-filtration', 'Fryer Oil Filtration Equipment and Supplies', 'Equipment and supplies for filtering fryer oil.', 'commercial-fryers'),
  ('fryer-parts-accessories', 'Fryer Parts and Accessories', 'Replacement parts and accessories for commercial fryers.', 'commercial-fryers'),
  ('outdoor-steamers-fryers', 'Outdoor Steamers and Fryers', 'Outdoor commercial steamers and fryers.', 'commercial-fryers'),
  ('fryer-baskets', 'Fryer Baskets', 'Replacement and specialty baskets for commercial fryers.', 'commercial-fryers'),
  ('pressure-fryers', 'Pressure Fryers', 'Commercial pressure fryers for fast, consistent cooking.', 'commercial-fryers'),
  ('air-fryers', 'Commercial Air Fryers', 'Commercial air fryers for lower-oil cooking.', 'commercial-fryers'),
  ('food-truck-fryers', 'Food Truck Fryers', 'Commercial fryers suited to mobile foodservice.', 'commercial-fryers'),
  ('fry-dump-stations', 'Fry Dump Stations', 'Heated dump stations for holding freshly fried foods.', 'commercial-fryers'),
  ('funnel-cake-fryers', 'Funnel Cake Fryers', 'Commercial fryers for funnel cakes and similar products.', 'commercial-fryers'),
  ('donut-fryers', 'Donut Fryers', 'Commercial fryers designed for donuts and other pastries.', 'commercial-fryers'),
  ('convection-ovens', 'Commercial Convection Ovens', 'Commercial convection ovens for even, efficient cooking.', 'commercial-ovens'),
  ('combination-ovens', 'Combination Ovens', 'Commercial combi ovens combining steam and convection cooking.', 'commercial-ovens'),
  ('rapid-cook-ovens', 'Rapid Cook Ovens', 'High-speed commercial ovens for fast service.', 'commercial-ovens'),
  ('conveyor-ovens', 'Conveyor Ovens', 'Commercial conveyor ovens for continuous cooking.', 'commercial-ovens'),
  ('pizza-ovens', 'Commercial Pizza Ovens', 'Commercial ovens for baking pizzas.', 'commercial-ovens'),
  ('cook-and-hold-ovens', 'Cook and Hold Ovens', 'Commercial ovens for cooking and holding prepared foods.', 'commercial-ovens'),
  ('commercial-microwaves', 'Commercial Microwaves', 'Commercial microwave ovens for foodservice.', 'commercial-ovens'),
  ('charcoal-ovens', 'Charcoal Ovens', 'Commercial charcoal-fired ovens.', 'commercial-ovens'),
  ('rotisserie-ovens', 'Rotisserie Ovens', 'Commercial rotisserie ovens for roasting meats and poultry.', 'commercial-ovens'),
  ('multi-cook-ovens', 'Multi-Cook Ovens', 'Commercial ovens for cooking multiple menu items at once.', 'commercial-ovens'),
  ('deck-ovens', 'Commercial Deck Ovens', 'Commercial deck ovens for baking and high-temperature cooking.', 'commercial-ovens'),
  ('bakery-convection-ovens', 'Bakery Convection Ovens', 'Commercial convection ovens for baking applications.', 'commercial-ovens'),
  ('ventless-ovens', 'Ventless Ovens', 'Commercial ovens with integrated ventless operation.', 'commercial-ovens'),
  ('smoker-ovens', 'Commercial Smoker Ovens', 'Commercial ovens for smoking and slow cooking.', 'commercial-ovens'),
  ('rack-ovens', 'Commercial Rack Ovens', 'Commercial rack ovens for batch baking.', 'commercial-ovens'),
  ('tandoor-ovens', 'Commercial Tandoor Ovens', 'Commercial tandoor ovens for traditional high-heat cooking.', 'commercial-ovens'),
  ('oven-parts-accessories', 'Oven Parts and Accessories', 'Replacement parts and accessories for commercial ovens.', 'commercial-ovens'),
  ('commercial-steamers', 'Commercial Steamers', 'Commercial steamers for cooking and reheating foods.', 'steam-cooking-equipment'),
  ('steam-kettles', 'Commercial Steam Kettles', 'Commercial steam kettles for soups, sauces, and batch cooking.', 'steam-cooking-equipment'),
  ('steam-cooker-parts', 'Steamer Parts and Accessories', 'Replacement parts and accessories for commercial steamers.', 'steam-cooking-equipment'),
  ('meat-choppers-and-grinders', 'Meat Choppers and Meat Grinders', 'Commercial equipment for grinding and chopping meat.', 'meat-processing'),
  ('meat-slicers', 'Meat Slicers', 'Commercial slicers for meat and deli products.', 'meat-processing'),
  ('meat-and-bone-saws', 'Meat and Bone Saws', 'Commercial saws for cutting meat and bone.', 'meat-processing'),
  ('meat-mixers-sausage-mixers', 'Meat Mixers and Sausage Mixers', 'Commercial mixers for meat and sausage preparation.', 'meat-processing'),
  ('meat-curing-chambers', 'Meat Curing Chambers', 'Commercial chambers for curing meat.', 'meat-processing'),
  ('meat-and-hamburger-presses', 'Meat and Hamburger Presses', 'Commercial presses for meat and hamburger patties.', 'meat-processing'),
  ('buffalo-choppers', 'Buffalo Choppers', 'Commercial bowl cutters and buffalo choppers.', 'meat-processing'),
  ('jerky-slicers', 'Jerky Slicers', 'Commercial slicers for jerky production.', 'meat-processing'),
  ('seafood-preparation-appliances', 'Seafood Preparation Appliances', 'Equipment for commercial seafood preparation.', 'meat-processing'),
  ('food-dehydrators', 'Food Dehydrators', 'Commercial dehydrators for food preparation and preservation.', 'meat-processing'),
  ('sausage-stuffers-and-casings', 'Sausage Stuffers and Casings', 'Commercial sausage stuffers and related supplies.', 'meat-processing'),
  ('meat-tenderizers-marinators', 'Commercial Meat Tenderizers and Marinators', 'Commercial equipment for tenderizing and marinating meat.', 'meat-processing'),
  ('meat-processing-parts', 'Meat Processing Parts and Accessories', 'Replacement parts and accessories for meat processing equipment.', 'meat-processing'),
  ('portion-scales', 'Portion Scales', 'Scales for accurate portioning in foodservice.', 'commercial-scales'),
  ('legal-for-trade-scales', 'Legal for Trade Scales', 'Certified commercial scales for legal-for-trade use.', 'commercial-scales'),
  ('bakers-dough-scales', 'Baker''s Dough Scales', 'Scales for weighing dough and bakery ingredients.', 'commercial-scales'),
  ('hanging-scales', 'Hanging Scales', 'Commercial hanging scales for produce, meat, and other goods.', 'commercial-scales'),
  ('pizza-scales', 'Pizza Scales', 'Scales for portioning pizza dough and toppings.', 'commercial-scales'),
  ('scale-parts-accessories', 'Scale Parts and Accessories', 'Replacement parts and accessories for commercial scales.', 'commercial-scales')
ON CONFLICT (id) DO NOTHING;

UPDATE catalog_products
SET image_url = NULL
WHERE image_url IN (
  '/image/cooking-equipment-restaurant-ranges.webp',
  '/image/cooking-equipment-commercial-grills.webp',
  '/image/cooking-equipment-commercial-fryers.webp',
  '/image/commercial-mixers.webp',
  '/image/foodprep-blenders.webp',
  '/image/foodprep-cutters.webp',
  '/image/food-preperation_final.webp',
  '/image/re-cooking-equipment.webp'
);

DELETE FROM catalog_products
WHERE id ~ '^product-(range|grill|fryer|mixer|blender|slicer|meat|scale)-[0-9]{3}$';
