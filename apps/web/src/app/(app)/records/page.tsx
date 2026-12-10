import type { Metadata } from "next";
import { RecordsScreen } from "./records-screen";

export const metadata: Metadata = { title: "Health records" };

export default function Page() {
  return <RecordsScreen />;
}
