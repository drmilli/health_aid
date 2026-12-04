import Link from "next/link";
import { EmptyState } from "@health-aid/ui";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto max-w-xl px-4 py-24">
      <EmptyState
        title="Page not found"
        description="The page you are looking for does not exist or has moved."
        action={<Link className="font-medium text-brand-700 underline" href="/">Go to the home page</Link>}
      />
    </main>
  );
}
