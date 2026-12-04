import type { Metadata } from "next";
import { LanguageSettings } from "./language-settings";

export const metadata: Metadata = { title: "Language & accessibility" };

export default function Page() {
  return <LanguageSettings />;
}
