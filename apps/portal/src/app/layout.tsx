import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { GeistSans } from "geist/font/sans";
import { StaffSessionProvider } from "@/features/auth/staff-session";
import "@/styles/globals.css";

export const metadata: Metadata = {
  title: { default: "Health Aid Portal", template: "%s | Health Aid Portal" },
  description: "Partner, provider and admin workspace for Health Aid.",
  robots: { index: false, follow: false },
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
        <StaffSessionProvider>{children}</StaffSessionProvider>
      </body>
    </html>
  );
}
