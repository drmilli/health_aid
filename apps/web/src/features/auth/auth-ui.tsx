import type { ReactNode } from "react";
import { cn } from "@health-aid/ui";

/** Shared look for the sign-in, sign-up, code and profile screens. */
export const authPrimary =
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-900 text-[15px] font-semibold text-white transition hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50";
export const authSecondary =
  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-surface text-[15px] font-semibold text-text ring-1 ring-border transition hover:bg-surface-muted";
export const authField = "h-12 rounded-xl";

const steps = ["Email", "Code", "Profile"];

/** Three-step progress for new accounts: email, code, profile. */
export function AuthSteps({ current }: { current: 1 | 2 | 3 }) {
  return (
    <ol aria-label={`Step ${current} of ${steps.length}`} className="mb-8 flex items-center gap-2">
      {steps.map((label, index) => {
        const step = index + 1;
        return (
          <li key={label} className="flex flex-1 flex-col gap-1.5">
            <span className={cn("h-1 rounded-full", step <= current ? "bg-brand-900" : "bg-border")} />
            <span className={cn("text-xs", step === current ? "font-medium text-text" : "text-text-muted")} aria-current={step === current ? "step" : undefined}>
              {label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function AuthHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header>
      <h1 className="text-[28px] font-semibold leading-tight tracking-tight text-text sm:text-[32px]">{title}</h1>
      {children && <p className="mt-2 text-[15px] leading-relaxed text-text-muted">{children}</p>}
    </header>
  );
}

export function OrDivider({ label = "or" }: { label?: string }) {
  return (
    <div className="flex items-center gap-3 text-xs text-text-muted">
      <span className="h-px flex-1 bg-border" />
      {label}
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}
