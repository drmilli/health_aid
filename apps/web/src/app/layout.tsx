import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { GeistSans } from "geist/font/sans";
import { SessionProvider } from "@/features/auth";
import { InstallPrompt } from "@/features/install/install-prompt";
import { site } from "@/lib/site";
import "@/styles/globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.title, template: "%s | Health Aid" },
  description: site.description,
  keywords: ["healthcare Nigeria", "book a doctor", "online doctor", "telehealth Nigeria", "lab tests", "pharmacy", "verified clinicians", "health records"],
  alternates: { canonical: "/" },
  openGraph: { type: "website", siteName: site.name, locale: site.locale, url: "/", title: site.title, description: site.description },
  twitter: { card: "summary_large_image", title: site.title, description: site.description },
  robots: { index: true, follow: true },
  formatDetection: { telephone: false },
  applicationName: "Health Aid",
  appleWebApp: { capable: true, title: "Health Aid", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#1d5d83" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-NG" className={GeistSans.variable}>
      <body className="min-h-dvh antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-surface focus:px-4 focus:py-2"
        >
          Skip to content
        </a>
        <SessionProvider>{children}</SessionProvider>
        <InstallPrompt />
      </body>
    </html>
  );
}
