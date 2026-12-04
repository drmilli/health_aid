import { EmptyState } from "./empty-state";
import { PageHeader } from "./page-header";

/** Temporary scaffold for routes whose feature is not built yet. Delete usages as features land. */
export function PlaceholderPage({ title, description, todo }: { title: string; description: string; todo: string }) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <EmptyState title="Not built yet" description={todo} />
    </>
  );
}
