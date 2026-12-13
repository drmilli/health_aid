import type { Metadata } from "next";
import { ResultsScreen } from "./screen";

export const metadata: Metadata = { title: "Results upload" };

export default function Page() {
  return <ResultsScreen />;
}
