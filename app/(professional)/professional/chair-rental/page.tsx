import { redirect } from "next/navigation";

export default function ChairRentalRedirect() {
  redirect("/professional/workspace?tab=rentals");
}
