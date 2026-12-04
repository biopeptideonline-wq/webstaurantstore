import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import { StorefrontStateProvider } from "./storefront-state";
import { siteUrl } from "@/lib/site-url";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: siteUrl,
  title: {
    default: "webstaurantstore.shop | Restaurant Equipment & Supplies",
    template: "%s | webstaurantstore.shop",
  },
  description:
    "Browse restaurant equipment and food preparation products for professional kitchens.",
  verification: {
    google: process.env.GOOGLE_SITE_VERIFICATION,
    other: process.env.BING_SITE_VERIFICATION
      ? { "msvalidate.01": process.env.BING_SITE_VERIFICATION }
      : undefined,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  const tawkScriptUrl = getTawkScriptUrl();

  return (
    <html
      lang="en"
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <StorefrontStateProvider>{children}</StorefrontStateProvider>
        {tawkScriptUrl && (
          <Script src={tawkScriptUrl} strategy="lazyOnload" />
        )}
      </body>
    </html>
  );
}

function getTawkScriptUrl() {
  const propertyId = process.env.NEXT_PUBLIC_TAWK_TO_PROPERTY_ID?.trim() ?? "";
  const widgetId = process.env.NEXT_PUBLIC_TAWK_TO_WIDGET_ID?.trim() ?? "";

  if (!propertyId && !widgetId) return null;
  if (
    !propertyId ||
    !widgetId ||
    !/^[A-Za-z0-9_-]+$/.test(propertyId) ||
    !/^[A-Za-z0-9_-]+$/.test(widgetId)
  ) {
    throw new Error("Set valid Tawk.to Property ID and Widget ID environment variables.");
  }

  return `https://embed.tawk.to/${propertyId}/${widgetId}`;
}
