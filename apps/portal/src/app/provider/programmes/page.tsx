import type { Metadata } from "next";
import { ProgrammesScreen } from "./screen";

export const metadata: Metadata = { title: "Services & programmes" };

export default function Page() {
  return <ProgrammesScreen />;
}
