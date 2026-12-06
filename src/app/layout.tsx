import type { Metadata } from "next";
import localFont from "next/font/local";
import SmoothScroll from "@/components/providers/SmoothScroll";
import QueryProvider from "@/components/providers/QueryProvider";
import PressFeedback from "@/components/motion/PressFeedback";
import Toaster from "@/components/ui/Toaster";
import { siteConfig } from "@/config/site";
import "./globals.css";

// Montserrat is A&N's only typeface. It's a variable font, so every weight
// the designs use (300 to 700) comes from one file. The file is in the
// project (Google Fonts' latin subset, SIL Open Font License) so neither the
// dev server nor a build has to reach fonts.googleapis.com; when that failed,
// pages fell back to Arial, which has no light weight.
const montserrat = localFont({
  src: "./fonts/montserrat-latin-variable.woff2",
  variable: "--font-montserrat",
  weight: "100 900",
  style: "normal",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.title,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-GB"
      className={`${montserrat.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <head>
        {/* Marks that scripts run, before first paint, so hero headings can
            start hidden for their reveal (see globals.css) */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body className="flex min-h-full flex-col pb-(--dock-h)">
        <QueryProvider>
        <SmoothScroll>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:bg-navy focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-white"
          >
            Skip to content
          </a>
          {/* The storefront chrome lives in app/(site)/layout.tsx, so the
              admin dashboard can have its own shell */}
          {children}
          <Toaster />
          <PressFeedback />
        </SmoothScroll>
        </QueryProvider>
      </body>
    </html>
  );
}
