import type { ComponentType, ReactNode, SVGProps } from "react";
import { ComingSoonScreen } from "@/components/app/coming-soon-screen";
import { env } from "@/lib/env";

/**
 * Screens built on synthetic sample data render only in demo mode. In real deployments they show
 * "coming soon" until their backend module exists, so no made-up listings, prices or results reach users.
 */
export function PreviewGate({
  children,
  title,
  description,
  icon,
  backHref,
}: {
  children: ReactNode;
  title: string;
  description: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  backHref?: string;
}) {
  if (env.demoMode) return <>{children}</>;
  return <ComingSoonScreen title={title} description={description} icon={icon} backHref={backHref} />;
}
