import { Suspense } from "react";
import Link from "next/link";
import { readStorefrontPage } from "@/lib/storefront-data";
import { HomeCatalog, StorefrontLayout } from "./storefront";
import { StoreHeroCarousel } from "./store-hero-carousel";
import type { Metadata } from "next";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const popularBrands = [
  { name: "Rubbermaid", detail: "Commercial Products", style: "rubbermaid" },
  { name: "Edlund", style: "edlund" },
  { name: "san jamar", style: "sanjamar" },
  { name: "Vollrath", style: "vollrath" },
  { name: "Mercer Culinary", style: "mercer" },
  { name: "CAMBRO", detail: "TRUSTED DURABILITY", style: "cambro" },
  { name: "CARLISLE", style: "carlisle" },
  { name: "AMANA", detail: "COMMERCIAL", style: "amana" },
  { name: "true", style: "true" },
];

export default function Home() {
  return (
    <StorefrontLayout>
      <Suspense fallback={<HomePageLoading />}>
        <HomePageContent />
      </Suspense>
    </StorefrontLayout>
  );
}

async function HomePageContent() {
  const pageContent = await readStorefrontPage("home");
  const hero = pageContent?.hero;
  const heroImages = hero?.images?.length ? hero.images : hero?.imageUrl ? [hero.imageUrl] : [];

  return (
    <>
      <StoreHeroCarousel as="section" className="store-hero" images={heroImages}>
        <div className="store-hero-inner">
          <div className="store-hero-copy">
            {(hero?.eyebrow || !pageContent) && (
              <span className="store-eyebrow">{hero?.eyebrow || "COOKING & FOOD PREPARATION"}</span>
            )}
            {(hero?.title || !pageContent) && (
              <h1>{hero?.title || "Everything your kitchen needs to get cooking."}</h1>
            )}
            {(hero?.description || !pageContent) && (
              <p>{hero?.description || "Shop dependable cooking equipment and food preparation tools for every service, from prep table to cook line."}</p>
            )}
            {(!pageContent || (hero?.ctaLabel && hero.ctaUrl)) && (
              <Link className="store-primary-button" href={hero?.ctaUrl || "#departments"}>
                {hero?.ctaLabel || "Shop kitchen equipment"} <span aria-hidden="true">→</span>
              </Link>
            )}
          </div>
          <div className="store-hero-art" aria-hidden="true">
            <div className="store-hero-art-circle">
              <span className="store-hero-art-mark">SD</span>
            </div>
            <div className="store-hero-art-label">BUILT FOR THE BACK OF HOUSE</div>
          </div>
        </div>
      </StoreHeroCarousel>

      <div className="store-content">
        {!pageContent && (
          <div className="store-value-row" aria-label="Store benefits">
            <div><strong>Cooking equipment</strong><span>Ranges, ovens, fryers, and more</span></div>
            <div><strong>Food preparation</strong><span>Prep tools, mixers, and processors</span></div>
            <div><strong>Made for busy kitchens</strong><span>Find the essentials for every service</span></div>
          </div>
        )}

        <Suspense fallback={<HomeCatalogLoading />}>
          <HomeCatalog />
        </Suspense>
      </div>

      {!pageContent && (
        <section className="store-brands-section" aria-labelledby="popular-brands-title">
          <div className="store-container">
            <h2 id="popular-brands-title">Shop Popular Brands</h2>
            <div className="store-brands-viewport">
              <div className="store-brands-track">
                <PopularBrandLinks />
                <PopularBrandLinks decorative />
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}

function HomePageLoading() {
  return (
    <>
      <section className="store-hero">
        <div className="store-hero-inner">
          <div className="store-loading" aria-label="Loading homepage content">
            <span />
            <span />
          </div>
        </div>
      </section>
      <div className="store-content"><HomeCatalogLoading /></div>
    </>
  );
}

function PopularBrandLinks({ decorative = false }: { decorative?: boolean }) {
  return (
    <ul className="store-brands-list" aria-hidden={decorative || undefined}>
      {popularBrands.map((brand) => (
        <li className={`store-brand-tile brand-${brand.style}`} key={brand.style}>
          <Link
            aria-label={`Shop ${brand.name} products`}
            href={`/search?q=${encodeURIComponent(brand.name)}`}
            tabIndex={decorative ? -1 : undefined}
            title={`Shop ${brand.name} products`}
          >
            <span className="store-brand-wordmark">{brand.name}</span>
            {brand.detail && <span className="store-brand-detail">{brand.detail}</span>}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function HomeCatalogLoading() {
  return (
    <div className="store-loading" aria-label="Loading catalog">
      <span />
      <span />
      <span />
    </div>
  );
}
