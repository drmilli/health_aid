import type { ReactNode } from "react";
import { SiteFooter } from "@/features/marketing";

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      {children}
      <SiteFooter />
    </div>
  );
}
