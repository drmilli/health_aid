import type { ComponentType, SVGProps } from "react";
import { ScreenHeader } from "./screen-header";

/** Styled placeholder for in-app screens whose backend is not built yet. */
export function ComingSoonScreen({
  title,
  description,
  icon: Icon,
  backHref = "/dashboard",
}: {
  title: string;
  description: string;
  icon: ComponentType<SVGProps<SVGSVGElement>>;
  backHref?: string;
}) {
  return (
    <div className="mx-auto w-full max-w-3xl lg:px-10 lg:pt-10">
      <ScreenHeader title={title} backHref={backHref} />
      <div className="px-4 lg:px-0">
        <div className="flex flex-col items-center rounded-3xl bg-surface px-6 py-16 text-center ring-1 ring-border">
          <span className="grid size-16 place-items-center rounded-3xl bg-surface-muted text-brand-700">
            <Icon className="size-8" />
          </span>
          <p className="mt-5 text-lg font-semibold text-brand-900">Coming soon</p>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-text-muted">{description}</p>
        </div>
      </div>
    </div>
  );
}
