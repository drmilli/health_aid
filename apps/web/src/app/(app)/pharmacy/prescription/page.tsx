import { redirect } from "next/navigation";

// Prescriptions from your records are picked at Pharmacy checkout.
export default function Page() {
  redirect("/pharmacy");
}
