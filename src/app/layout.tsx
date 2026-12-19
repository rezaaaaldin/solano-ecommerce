import type { Metadata } from "next";
import "./globals.css";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "SOLANO — Women's Streetwear Indonesia",
    template: "%s | SOLANO",
  },
  description:
    "SOLANO Drop 01: Koleksi Acubi & Y2K streetwear wanita dengan 3D Archive Lookbook, On-Model Try-On Studio instan, dan pengiriman ke 27+ kota Indonesia.",
  keywords: [
    "SOLANO",
    "Acubi streetwear",
    "Y2K women's fashion Indonesia",
    "virtual try-on studio",
    "Next.js e-commerce",
  ],
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: "SOLANO",
    title: "SOLANO — Women's Streetwear Indonesia",
    description:
      "Koleksi Acubi & Y2K streetwear wanita dengan 3D Archive Lookbook dan On-Model Try-On Studio instan.",
    images: [
      {
        url: "/images/hero-campaign.jpg",
        width: 1408,
        height: 768,
        alt: "SOLANO Drop 01 — Women's Acubi & Y2K Streetwear Campaign",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "SOLANO — Women's Streetwear Indonesia",
    description:
      "Koleksi Acubi & Y2K streetwear wanita dengan On-Model Try-On Studio instan.",
    images: ["/images/hero-campaign.jpg"],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Doto:wght@500..800&family=Instrument+Serif:ital@0;1&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Space+Grotesk:wght@400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-sans antialiased bg-[#F7F6F3] text-[#141416] selection:bg-[#EA580C] selection:text-white">
        {children}
      </body>
    </html>
  );
}
