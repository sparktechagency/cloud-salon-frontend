import { redirect } from "next/navigation";

export default function WorkspaceBookingRedirect() {
  redirect("/professional/workspace?tab=rentals");
}
