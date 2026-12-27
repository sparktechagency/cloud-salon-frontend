import { redirect } from "next/navigation";

export default function MyRentalsRedirect() {
  redirect("/professional/workspace?tab=rentals");
}
