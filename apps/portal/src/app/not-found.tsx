import Link from "next/link";
import { EmptyState } from "@health-aid/ui";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto max-w-xl px-4 py-24">
      <EmptyState
        title="Page not found"
        description="This page does not exist or you do not have access to it."
        action={<Link className="font-medium text-brand-700 underline" href="/sign-in">Back to sign in</Link>}
      />
    </main>
  );
}
