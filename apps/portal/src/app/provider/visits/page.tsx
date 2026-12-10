import type { Metadata } from "next";
import { VisitsScreen } from "./visits-screen";

export const metadata: Metadata = { title: "Online visits" };

export default function Page() {
  return <VisitsScreen />;
}
