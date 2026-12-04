import type { Metadata } from "next";
import { PersonalScreen } from "./personal-screen";

export const metadata: Metadata = { title: "Personal information" };

export default function Page() {
  return <PersonalScreen />;
}
