import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProfileReviewScreen } from "./profile-review-screen";

export const metadata: Metadata = { title: "Review profile" };

export default async function Page({ params }: { params: Promise<{ kind: string; id: string }> }) {
  const { kind, id } = await params;
  if (kind !== "providers" && kind !== "partners") notFound();
  return <ProfileReviewScreen kind={kind} id={id} />;
}
