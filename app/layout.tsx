import type { Metadata } from 'next';
import { Instrument_Sans, Syne } from "next/font/google";
import "./globals.css";
import SiteChrome from "@/components/SiteChrome";
import StructuredData from "@/components/StructuredData";
import Script from "next/script";
import { Providers } from "./providers";

const instrumentSans = Instrument_Sans({
  variable: "--font-instrument-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const siteUrl = 'https://www.wearelynks.com';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'We Are LYNKS | Web Design, Development & Digital Marketing in the Isle of Man',
    template: '%s | We Are LYNKS',
  },
  description:
    'We Are LYNKS is an Isle of Man digital agency delivering bespoke web development, app development, branding, SEO, social media and marketing solutions that help businesses grow.',
  keywords: [
    'web design Isle of Man',
    'web development Isle of Man',
    'digital agency Isle of Man',
    'app development',
    'SEO Isle of Man',
    'social media management',
    'branding',
    'We Are LYNKS',
  ],
  authors: [{ name: 'We Are LYNKS', url: siteUrl }],
  creator: 'We Are LYNKS',
  publisher: 'We Are LYNKS',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_GB',
    url: siteUrl,
    siteName: 'We Are LYNKS',
    title: 'We Are LYNKS | Web Design, Development & Digital Marketing',
    description:
      'Isle of Man digital agency delivering bespoke websites, apps, branding and marketing that help businesses grow.',
    images: [
      {
        url: '/og-image.jpg',
        width: 1200,
        height: 630,
        alt: 'We Are LYNKS | Digital Agency, Isle of Man',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'We Are LYNKS | Web Design, Development & Digital Marketing',
    description:
      'Isle of Man digital agency delivering bespoke websites, apps, branding and marketing that help businesses grow.',
    images: ['/og-image.jpg'],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${instrumentSans.variable} ${syne.variable} h-full antialiased dark`}
    >
      <head>
        <link rel="icon" type="image/png" href="/favicon/favicon-96x96.png" sizes="96x96" />
        <link rel="icon" type="image/svg+xml" href="/favicon/favicon.svg" />
        <link rel="shortcut icon" href="/favicon/favicon.ico" />
        <link rel="apple-touch-icon" sizes="180x180" href="/favicon/apple-touch-icon.png" />
        <link rel="manifest" href="/favicon/site.webmanifest" />
        <Script async src="https://www.googletagmanager.com/gtm.js?id=GTM-NZKCV3HT" strategy="afterInteractive" />
        <Script id="gtm-init" strategy="afterInteractive">
          {`window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());`}
        </Script>
        <StructuredData />
      </head>
      <body className="min-h-full flex flex-col bg-[#0c0f17] text-white font-sans">
        <noscript>
          <iframe
            src="https://www.googletagmanager.com/ns.html?id=GTM-NZKCV3HT"
            height="0"
            width="0"
            style={{ display: 'none', visibility: 'hidden' }}
          />
        </noscript>
        <Providers>
          <SiteChrome>{children}</SiteChrome>
        </Providers>
      </body>
    </html>
  );
}
