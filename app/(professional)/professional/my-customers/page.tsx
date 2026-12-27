"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Search, Users } from "lucide-react";
import { useDashboardAppointments } from "@/components/dashboard/useDashboardAppointments";
import { getErrorMessage } from "@/utils/getErrorMessage";

interface Customer {
  id: string;
  name: string;
  image: string;
  completedVisits: number;
  upcoming: number;
  totalSpent: number;
  lastVisit: Date | null;
}

const PAGE_SIZE = 10;
const DEAD_STATUSES = ["cancelled", "auto_cancelled", "rejected", "expired", "no_show"];

/** One row per customer, built from the bookings this account can see. */
const toCustomers = (appointments: any[]): Customer[] => {
  const byId = new Map<string, Customer>();
  for (const appointment of appointments) {
    const person = appointment.customer;
    if (!person?._id) continue;
    const status = String(appointment.status || "").toLowerCase();
    if (DEAD_STATUSES.includes(status)) continue;

    const customer = byId.get(person._id) || {
      id: person._id,
      name: `${person.firstName || ""} ${person.lastName || ""}`.trim() || person.email || "Customer",
      image: person.image || "",
      completedVisits: 0,
      upcoming: 0,
      totalSpent: 0,
      lastVisit: null,
    };
    if (status === "completed") {
      const visit = new Date(appointment.startsAt);
      customer.completedVisits += 1;
      if (!customer.lastVisit || visit > customer.lastVisit) customer.lastVisit = visit;
    } else {
      customer.upcoming += 1;
    }
    if (appointment.paymentStatus === "paid") customer.totalSpent += Number(appointment.pricing?.total) || 0;
    byId.set(person._id, customer);
  }
  return [...byId.values()].sort(
    (a, b) => (b.lastVisit?.getTime() || 0) - (a.lastVisit?.getTime() || 0) || a.name.localeCompare(b.name),
  );
};

export default function MyCustomersPage() {
  const isBusiness = usePathname().startsWith("/business");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const { data, isLoading, isError, error, refetch } = useDashboardAppointments();

  const customers = useMemo(() => toCustomers(Array.isArray(data?.data) ? data.data : []), [data]);
  const query = searchQuery.trim().toLowerCase();
  const filtered = query ? customers.filter((c) => c.name.toLowerCase().includes(query)) : customers;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(currentPage, totalPages);
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-6 pb-16">
      <div className="space-y-1">
        <h1 className="font-extrabold text-3xl sm:text-4xl text-foreground tracking-tight">
          {isBusiness ? "Clients" : "My Customers"}
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          {isLoading ? "Loading..." : `${customers.length} ${customers.length === 1 ? "customer has" : "customers have"} booked with you`}
        </p>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-3 pointer-events-none" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setCurrentPage(1);
          }}
          placeholder="Search customers by name..."
          aria-label="Search customers"
          className="w-full bg-accent border border-border rounded-md pl-10 pr-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary transition-colors"
        />
      </div>

      <div className="bg-card border border-border rounded-lg overflow-hidden shadow-xs">
        <div className="bg-accent px-6 py-3.5 text-xs font-semibold text-muted-foreground uppercase tracking-wider border-b border-border hidden md:grid grid-cols-12 items-center">
          <div className="col-span-4">Customer</div>
          <div className="col-span-2">Visits</div>
          <div className="col-span-2">Upcoming</div>
          <div className="col-span-2">Total paid</div>
          <div className="col-span-2">Last visit</div>
        </div>

        {isLoading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-10 rounded-md bg-accent animate-pulse" />
            ))}
          </div>
        ) : isError ? (
          <div className="p-12 text-center text-sm text-muted-foreground">
            {getErrorMessage(error as any, "Your customers could not be loaded.")}{" "}
            <button type="button" onClick={() => refetch()} className="text-primary font-semibold hover:underline cursor-pointer">
              Try again
            </button>
          </div>
        ) : visible.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <Users className="w-9 h-9 text-muted-foreground mx-auto" />
            <p className="text-sm text-muted-foreground">
              {query ? `No customer matches "${searchQuery}".` : "Customers appear here after their first booking with you."}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {visible.map((customer) => (
              <li
                key={customer.id}
                className="px-6 py-4 grid grid-cols-2 md:grid-cols-12 items-center gap-3 md:gap-0 text-sm hover:bg-accent/50 transition-colors"
              >
                <div className="col-span-2 md:col-span-4 flex items-center gap-3 min-w-0">
                  <span className="w-9 h-9 rounded-md overflow-hidden bg-accent shrink-0 border border-border flex items-center justify-center font-bold text-xs text-primary">
                    {customer.image ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img src={customer.image} alt="" className="w-full h-full object-cover" />
                    ) : (
                      customer.name[0].toUpperCase()
                    )}
                  </span>
                  <span className="font-semibold text-foreground truncate">{customer.name}</span>
                </div>
                <Cell label="Visits">{customer.completedVisits}</Cell>
                <Cell label="Upcoming">{customer.upcoming}</Cell>
                <Cell label="Total paid">${customer.totalSpent.toFixed(2)}</Cell>
                <Cell label="Last visit">
                  {customer.lastVisit
                    ? customer.lastVisit.toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric", year: "numeric" })
                    : "Not yet"}
                </Cell>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex items-center justify-between text-xs sm:text-sm">
        <Link
          href={isBusiness ? "/business/bookings" : "/professional/service-bookings"}
          className="font-semibold text-primary hover:underline"
        >
          View all bookings
        </Link>
        {totalPages > 1 && (
          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={page === 1}
              onClick={() => setCurrentPage(page - 1)}
              className="px-3 py-1.5 rounded-md border border-border font-medium disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Prev
            </button>
            <span className="text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            <button
              type="button"
              disabled={page === totalPages}
              onClick={() => setCurrentPage(page + 1)}
              className="px-3 py-1.5 rounded-md border border-border font-medium disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Cell({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="md:col-span-2 text-foreground text-xs sm:text-sm">
      <span className="md:hidden text-xs text-muted-foreground block">{label}</span>
      {children}
    </div>
  );
}
