import type { Metadata } from "next";
import { ReviewsScreen } from "./screen";

export const metadata: Metadata = { title: "Reviews" };

export default function Page() {
  return <ReviewsScreen />;
}
