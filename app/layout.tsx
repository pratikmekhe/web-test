import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";

const fraunces = Fraunces({ variable: "--font-fraunces", subsets: ["latin"] });
const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });

// Replace with the real domain once it is connected (deploy-vercel skill).
const SITE_URL = "https://ember-coffee.example";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Small-batch Indian coffee, roasted in Bengaluru | Ember",
  description:
    "Ember Coffee Roasters roasts small batches of Indian estate coffee every week and ships it fresh to home brewers.",
  openGraph: {
    title: "Ember Coffee Roasters",
    description: "Small-batch Indian coffee, roasted in Bengaluru and shipped within 7 days of roasting.",
    images: [{ url: "/images/share.webp", width: 1200, height: 630, alt: "Ember Coffee Roasters" }],
    type: "website",
  },
  twitter: { card: "summary_large_image", images: ["/images/share.webp"] },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable} antialiased`}>
      <body>{children}</body>
    </html>
  );
}
