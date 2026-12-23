"use client";

import React, { useEffect, useState } from "react";
import { BarChart3, CalendarCheck, Armchair, Users, Loader2 } from "lucide-react";
import { getToken } from "@/utils/storage";

export default function BusinessAnalyticsPage() {
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<any>(null);
  const [appointmentsCount, setAppointmentsCount] = useState(0);
  const [rentalsCount, setRentalsCount] = useState(0);

  useEffect(() => {
    const loadAnalytics = async () => {
      setLoading(true);
      try {
        const token = getToken();
        const headers = { Authorization: `Bearer ${token}` };
        const [ovRes, aptRes, rntRes] = await Promise.all([
          fetch("/api/v1/analytics/overview/salon", { headers }),
          fetch("/api/v1/appointments/salon?limit=1", { headers }),
          fetch("/api/v1/chair-rentals/my-rentals?as=salon&limit=1", { headers }),
        ]);
        const [ovJson, aptJson, rntJson] = await Promise.all([
          ovRes.json(),
          aptRes.json(),
          rntRes.json(),
        ]);
        if (ovRes.ok && ovJson?.data) setOverview(ovJson.data);
        if (aptRes.ok) {
          setAppointmentsCount(
            aptJson?.pagination?.total ?? (Array.isArray(aptJson?.data) ? aptJson.data.length : 0),
          );
        }
        if (rntRes.ok) {
          setRentalsCount(
            rntJson?.pagination?.total ?? (Array.isArray(rntJson?.data) ? rntJson.data.length : 0),
          );
        }
      } catch {
        // Fallback to zeros
      } finally {
        setLoading(false);
      }
    };
    loadAnalytics();
  }, []);

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="w-4 h-4 animate-spin" />
        Loading operational analytics...
      </div>
    );
  }

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-[#D99722]" />
          Operational Analytics
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Live appointment volume, workspace rentals, and salon activity overview.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border bg-card p-5 space-y-1">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <CalendarCheck className="w-4 h-4 text-[#D99722]" />
            Total Salon Bookings
          </p>
          <p className="text-3xl font-bold">
            {overview?.totalSalonBookings ?? appointmentsCount}
          </p>
        </div>

        <div className="rounded-xl border bg-card p-5 space-y-1">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Armchair className="w-4 h-4 text-emerald-500" />
            Workspace Rentals
          </p>
          <p className="text-3xl font-bold">
            {overview?.totalRentals ?? rentalsCount}
          </p>
        </div>

        <div className="rounded-xl border bg-card p-5 space-y-1">
          <p className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Users className="w-4 h-4 text-blue-500" />
            This Month Salon Income
          </p>
          <p className="text-3xl font-bold">
            ${Number(overview?.monthEarnings ?? 0).toFixed(2)}
          </p>
          <p className="text-[11px] text-muted-foreground">
            Rentals: ${Number(overview?.monthRentalIncome ?? 0).toFixed(2)} • Placed Share: ${Number(overview?.monthOwnerShare ?? 0).toFixed(2)}
          </p>
        </div>
      </div>
    </div>
  );
}
