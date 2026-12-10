import type { Metadata } from "next";
import { StaffAccessScreen } from "./staff-access-screen";

export const metadata: Metadata = { title: "Staff access" };

export default function Page() {
  return <StaffAccessScreen />;
}
