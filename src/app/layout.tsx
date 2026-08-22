import type { Metadata, Viewport } from "next";
import { Cormorant_Garamond, Outfit, Noto_Sans_Devanagari } from "next/font/google";
import { Toaster } from "sonner";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { AuthProvider } from "@/components/providers/auth-provider";
import { CartProvider } from "@/components/providers/cart-provider";
import { OrganizationJsonLd } from "@/components/seo/json-ld";
import "./globals.css";

const outfit = Outfit({
  variable: "--font-outfit",
  subsets: ["latin"],
});

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const notoDeva = Noto_Sans_Devanagari({
  variable: "--font-noto-deva",
  subsets: ["devanagari"],
  weight: ["400", "600"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"),
  title: {
    default: "DivyaKala — Sacred sculptures of Gods, Goddesses & Saints",
    template: "%s | DivyaKala",
  },
  description:
    "Premium Indian e-commerce for handcrafted God, Goddess and Saint sculptures. Brass, bronze and marble-look murtis shipped across India.",
  keywords: [
    "god idol online",
    "brass murti",
    "sai baba idol",
    "vitthal rukmini",
    "ganesha statue",
    "buy idols India",
  ],
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: "DivyaKala",
    title: "DivyaKala — Sacred sculptures",
    description: "Handcrafted idols of Gods, Goddesses and Saints, delivered across India.",
  },
  robots: { index: true, follow: true },
  manifest: "/manifest.webmanifest",
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  themeColor: "#6f1d1b",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-IN"
      className={`${outfit.variable} ${cormorant.variable} ${notoDeva.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-cream text-ink">
        <OrganizationJsonLd />
        <AuthProvider>
          <CartProvider>
            <SiteHeader />
            <main className="flex-1">{children}</main>
            <SiteFooter />
            <Toaster richColors position="top-right" />
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
