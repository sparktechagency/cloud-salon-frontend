"use client";

import { History } from "lucide-react";
import { useGetAppointmentEventsQuery } from "@/features/appointment/appointmentApi";
import { useGetChairRentalEventsQuery } from "@/features/chairRental/chairRentalApi";

interface BookingEvent {
  _id: string;
  fromStatus?: string;
  toStatus?: string;
  fromPaymentStatus?: string;
  toPaymentStatus?: string;
  actor?: { firstName?: string; lastName?: string } | null;
  reason?: string;
  createdAt: string;
}

const words = (value: string) => value.replace(/_/g, " ");

const describe = (event: BookingEvent) => {
  const changes: string[] = [];
  if (event.toStatus && event.toStatus !== event.fromStatus) {
    changes.push(event.fromStatus ? `Status changed to ${words(event.toStatus)}` : `Booking created (${words(event.toStatus)})`);
  }
  if (event.toPaymentStatus && event.toPaymentStatus !== event.fromPaymentStatus) {
    changes.push(`Payment ${words(event.toPaymentStatus)}`);
  }
  return changes.join(" · ") || "Booking updated";
};

/** Timeline of everything that happened to a booking. Hidden when there is nothing to show. */
export default function ActivityHistory({ type, id }: { type: "appointment" | "rental"; id?: string }) {
  const appointment = useGetAppointmentEventsQuery(id, { skip: !id || type !== "appointment" });
  const rental = useGetChairRentalEventsQuery(id, { skip: !id || type !== "rental" });
  const result = type === "appointment" ? appointment : rental;
  const events: BookingEvent[] = !result.isError && Array.isArray(result.data?.data) ? result.data.data : [];
  if (events.length === 0) return null;

  return (
    <section className="p-4 rounded-xl bg-accent/30 border border-border/70 space-y-3">
      <h4 className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
        <History className="w-3.5 h-3.5 text-[#D99722]" /> Activity history
      </h4>
      <ol className="space-y-3 border-l border-border pl-4">
        {events.map((event) => {
          const actor = `${event.actor?.firstName || ""} ${event.actor?.lastName || ""}`.trim();
          return (
            <li key={event._id} className="relative text-xs">
              <span className="absolute -left-[20.5px] top-1 w-2 h-2 rounded-full bg-[#D99722]" />
              <p className="font-semibold text-foreground">{describe(event)}</p>
              <p className="text-muted-foreground">
                {new Date(event.createdAt).toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}
                {` · ${actor || "Automatic"}`}
              </p>
              {event.reason && <p className="text-muted-foreground">{words(event.reason)}</p>}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
