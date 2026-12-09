import type { Metadata } from "next";
import { ContentScreen } from "./content-screen";

export const metadata: Metadata = { title: "Content moderation" };

export default function Page() {
  return <ContentScreen />;
}
