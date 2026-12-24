import type { Metadata } from "next";
import { Schibsted_Grotesk } from "next/font/google";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { INIT_SCRIPT } from "@/lib/display-mode-init";
import "./globals.css";

const schibsted = Schibsted_Grotesk({
  variable: "--font-schibsted",
  subsets: ["latin"],
});

const TITLE = "Sydney RentSmart AI — Find Affordable Sydney Areas";
const DESCRIPTION =
  "Find Sydney areas you can actually afford. Sydney RentSmart AI uses NSW Fair Trading rental bond data and ABS Census income statistics to show renters which postcode areas match their rent budget or income, bedroom needs and workplace location.";

// "./" resolves against each page's own path, so every page names itself as
// canonical on this domain, including when opened at the old Vercel address.
export const metadata: Metadata = {
  metadataBase: new URL("https://rentsmart.harshvardan.com"),
  alternates: { canonical: "./" },
  title: TITLE,
  description: DESCRIPTION,
  applicationName: "Sydney RentSmart AI",
  openGraph: {
    url: "./",
    title: TITLE,
    description: DESCRIPTION,
    siteName: "Sydney RentSmart AI",
    type: "website",
    locale: "en_AU",
  },
  twitter: {
    card: "summary",
    title: TITLE,
    description: DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en-AU"
      data-mode="light"
      data-scroll-behavior="smooth"
      className={`${schibsted.variable} scroll-smooth`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: INIT_SCRIPT }} />
      </head>
      <body className="font-sans antialiased">
        <Navbar />
        <main className="min-h-[calc(100vh-3.5rem)]">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
