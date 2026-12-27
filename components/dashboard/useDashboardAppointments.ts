"use client";

import { usePathname } from "next/navigation";
import {
  useGetMyAppointmentQuery,
  useGetSalonAppointmentsQuery,
} from "@/features/appointment/appointmentApi";

/** The business area shows the whole salon, the professional area only the user's own bookings. */
export function useDashboardAppointments() {
  const isSalon = usePathname().startsWith("/business");
  const own = useGetMyAppointmentQuery(undefined, { skip: isSalon });
  const salon = useGetSalonAppointmentsQuery(undefined, { skip: !isSalon });
  return isSalon ? salon : own;
}
