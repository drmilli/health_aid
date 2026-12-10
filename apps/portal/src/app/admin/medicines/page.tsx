import type { Metadata } from "next";
import { MedicinesScreen } from "./medicines-screen";

export const metadata: Metadata = { title: "Medicines list" };

export default function Page() {
  return <MedicinesScreen />;
}
