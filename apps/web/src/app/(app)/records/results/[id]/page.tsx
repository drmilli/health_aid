import { redirect } from "next/navigation";

// Lab results live on the Lab tests screen, with each order's released result.
export default function Page() {
  redirect("/labs");
}
