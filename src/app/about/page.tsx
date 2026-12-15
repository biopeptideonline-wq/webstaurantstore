import type { Metadata } from "next";
import Link from "next/link";
import { absoluteSiteUrl } from "@/lib/site-url";
import { StorefrontLayout } from "../storefront";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Since 2004, WebstaurantStore has helped restaurants and commercial kitchens source equipment with fast shipping, low prices, detailed product info, and dedicated support.",
  alternates: { canonical: "/about" },
  openGraph: {
    title: "About Us",
    description:
      "Learn about WebstaurantStore, our beginnings since 2004, fast shipping, low prices, detailed product content, and customer support.",
    url: absoluteSiteUrl("/about"),
    type: "website",
  },
};

export default function AboutPage() {
  return (
    <StorefrontLayout>
      <div className="store-content store-policy-page">
        <nav className="store-breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">WebstaurantStore</Link>
          <span className="store-breadcrumb-item">
            <span aria-hidden="true">/</span>
            <span aria-current="page">About Us</span>
          </span>
        </nav>

        <article className="store-policy-card">
          <span className="store-eyebrow">ABOUT WEBSTAURANTSTORE.SHOP</span>
          <h1>About Us</h1>

          <div className="store-about-sections">
            <section>
              <h2>Our Beginnings</h2>
              <p>
                We&apos;re more than just an online retailer. Since 2004, we&apos;ve created an
                innovative, easy-to-use website to meet the purchasing needs of businesses from all
                over the globe.
              </p>
            </section>

            <section>
              <h2>What Makes Us Great?</h2>

              <div className="store-about-grid">
                <div className="store-about-item">
                  <h3>Fast Shipping</h3>
                  <p>
                    For more details about shipping from each of our warehouse locations check out
                    the Ground and Common Carrier estimated shipping times to your area.{" "}
                    <Link href="/shipping-policy">See estimated ship times.</Link>
                  </p>
                </div>

                <div className="store-about-item">
                  <h3>Low Prices</h3>
                  <p>
                    We have hundreds of thousands of products on our website and add more every day.
                    Our large volume of inventory means we get to offer you exceptionally low
                    prices.{" "}
                    <Link href="/categories/restaurant-equipment">Browse our equipment catalog.</Link>
                  </p>
                </div>

                <div className="store-about-item">
                  <h3>High Quality Content</h3>
                  <p>
                    We provide you with the relevant info you need to make the right purchasing
                    decisions. Every one of our product descriptions is written by a dedicated
                    content writer, complete with detailed specifications and features.
                  </p>
                </div>

                <div className="store-about-item">
                  <h3>Customer Support</h3>
                  <p>
                    Our friendly, knowledgeable Customer Solutions Specialists are here to assist
                    with your questions and concerns. Contact us for a quick, simple solution at{" "}
                    <a href="mailto:help@webstaurantstore.shop">help@webstaurantstore.shop</a> or{" "}
                    <a href="mailto:orders@webstaurantstore.shop">orders@webstaurantstore.shop</a>.
                  </p>
                </div>
              </div>
            </section>

            <section>
              <h2>Helpful Store Resources</h2>
              <ul className="store-about-links">
                <li>
                  <Link href="/categories/cooking-equipment">Shop Cooking Equipment</Link>
                </li>
                <li>
                  <Link href="/categories/food-preparation-equipment">
                    Shop Food Preparation Equipment
                  </Link>
                </li>
                <li>
                  <Link href="/payment-methods">Accepted Payment Methods</Link>
                </li>
                <li>
                  <Link href="/track-order">Track an Existing Order</Link>
                </li>
                <li>
                  <Link href="/returns-policy">Returns &amp; Refund Policy</Link>
                </li>
              </ul>
            </section>
          </div>
        </article>
      </div>
    </StorefrontLayout>
  );
}
