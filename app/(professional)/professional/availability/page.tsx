"use client";

import React, { useEffect, useState } from "react";
import { Clock, MapPin, Save, Loader2 } from "lucide-react";
import { getToken } from "@/utils/storage";
import { toast } from "sonner";

interface DaySlot {
  day: string;
  openTime: string;
  closeTime: string;
  isAvailable: boolean;
}

const DEFAULT_SCHEDULE: DaySlot[] = [
  { day: "Monday", openTime: "09:00", closeTime: "18:00", isAvailable: true },
  { day: "Tuesday", openTime: "09:00", closeTime: "18:00", isAvailable: true },
  { day: "Wednesday", openTime: "09:00", closeTime: "18:00", isAvailable: true },
  { day: "Thursday", openTime: "09:00", closeTime: "18:00", isAvailable: true },
  { day: "Friday", openTime: "09:00", closeTime: "18:00", isAvailable: true },
  { day: "Saturday", openTime: "10:00", closeTime: "16:00", isAvailable: true },
  { day: "Sunday", openTime: "10:00", closeTime: "16:00", isAvailable: false },
];

export default function ProfessionalAvailabilityPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isIndependentAvailable, setIsIndependentAvailable] = useState(true);
  const [workingRadiusKm, setWorkingRadiusKm] = useState(25);
  const [schedule, setSchedule] = useState<DaySlot[]>(DEFAULT_SCHEDULE);

  useEffect(() => {
    const loadProfile = async () => {
      setLoading(true);
      try {
        const token = getToken();
        const res = await fetch("/api/v1/users/me", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json();
        const pro = json?.data?.roleRef;
        if (pro) {
          if (typeof pro.isIndependentAvailable === "boolean") {
            setIsIndependentAvailable(pro.isIndependentAvailable);
          }
          if (typeof pro.workingRadiusKm === "number") {
            setWorkingRadiusKm(pro.workingRadiusKm);
          }
          if (
            Array.isArray(pro.independentAvailability) &&
            pro.independentAvailability.length > 0
          ) {
            setSchedule(pro.independentAvailability);
          }
        }
      } catch {
        toast.error("Failed to load availability settings");
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const token = getToken();
      const res = await fetch("/api/v1/professionals/me", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          isIndependentAvailable,
          workingRadiusKm: Number(workingRadiusKm) || 25,
          independentAvailability: schedule,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.message || "Failed to save availability");
        return;
      }
      toast.success("Availability & working radius saved!");
    } catch {
      toast.error("Failed to save availability");
    } finally {
      setSaving(false);
    }
  };

  const updateDay = (idx: number, patch: Partial<DaySlot>) => {
    setSchedule((prev) =>
      prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    );
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="w-4 h-4 animate-spin" />
        Loading availability settings...
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSave}
      className="p-6 md:p-8 max-w-4xl mx-auto space-y-6"
    >
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Clock className="w-6 h-6 text-[#D99722]" />
            Independent Availability & Radius
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Configure when you accept independent bookings and the travel radius
            for dynamic Cloud Salon workspace allocation.
          </p>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-lg bg-[#D99722] px-4 py-2 text-sm font-semibold text-white hover:bg-[#c2851a] disabled:opacity-60"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          Save Changes
        </button>
      </div>

      <div className="rounded-xl border bg-card p-5 grid grid-cols-1 md:grid-cols-2 gap-4">
        <label className="flex items-center justify-between gap-4 rounded-lg border p-4 cursor-pointer">
          <div>
            <p className="font-medium text-sm">Independent Availability</p>
            <p className="text-xs text-muted-foreground">
              Allow bookings outside salon shifts using dynamic workspaces
            </p>
          </div>
          <input
            type="checkbox"
            checked={isIndependentAvailable}
            onChange={(e) => setIsIndependentAvailable(e.target.checked)}
            className="h-4 w-4 accent-[#D99722]"
          />
        </label>

        <div className="rounded-lg border p-4 space-y-1.5">
          <label className="text-sm font-medium flex items-center gap-1.5">
            <MapPin className="w-4 h-4 text-[#D99722]" />
            Working Radius (km)
          </label>
          <input
            type="number"
            min={1}
            max={200}
            value={workingRadiusKm}
            onChange={(e) => setWorkingRadiusKm(Number(e.target.value))}
            className="w-full rounded-lg border bg-background px-3 py-1.5 text-sm"
          />
        </div>
      </div>

      <div className="rounded-xl border bg-card divide-y">
        {schedule.map((slot, idx) => (
          <div
            key={slot.day}
            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <label className="flex items-center gap-3 min-w-[140px]">
              <input
                type="checkbox"
                checked={slot.isAvailable}
                onChange={(e) =>
                  updateDay(idx, { isAvailable: e.target.checked })
                }
                className="h-4 w-4 accent-[#D99722]"
              />
              <span className="text-sm font-medium">{slot.day}</span>
            </label>

            <div className="flex items-center gap-2">
              <input
                type="time"
                value={slot.openTime}
                disabled={!slot.isAvailable}
                onChange={(e) => updateDay(idx, { openTime: e.target.value })}
                className="rounded-lg border bg-background px-3 py-1.5 text-sm disabled:opacity-50"
              />
              <span className="text-xs text-muted-foreground">to</span>
              <input
                type="time"
                value={slot.closeTime}
                disabled={!slot.isAvailable}
                onChange={(e) => updateDay(idx, { closeTime: e.target.value })}
                className="rounded-lg border bg-background px-3 py-1.5 text-sm disabled:opacity-50"
              />
            </div>
          </div>
        ))}
      </div>
    </form>
  );
}
