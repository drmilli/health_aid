"use client";

import { Alert, Button } from "@health-aid/ui";

// Never render error.message: it may contain internal or personal details.
export default function ErrorBoundary({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="mx-auto flex max-w-xl flex-col gap-4 px-4 py-24">
      <Alert tone="danger" title="Something went wrong">
        We could not load this page. Please try again.
      </Alert>
      <Button onClick={reset} className="self-start">Try again</Button>
    </main>
  );
}
