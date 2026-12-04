import type { Metadata } from "next";
import { DemoGate, PageHeader, SampleNote } from "@/components/kit";
import { ContentScreen } from "./content-screen";

export const metadata: Metadata = { title: "Content moderation" };

export default function Page() {
  return (
    <DemoGate title="Content" description="Content moderation." todo="Moderation for reviews, listings and articles.">
      <PageHeader title="Content moderation" description="Reviews, listings and health articles flagged automatically or by users. Clinical content needs clinical review." />
      <ContentScreen />
      <SampleNote />
    </DemoGate>
  );
}
