"use client";

import { useEffect, useState } from "react";
import { Loader2, MapPin, Save } from "lucide-react";
import { toast } from "sonner";
import { useCreateBusinessMutation } from "@/features/business/businessApi";
import { useGetMyProfileQuery } from "@/features/profile/profileApi";
import { GooglePlacesInput } from "@/components/ui/google-places-input";
import { fastReverseGeocode } from "@/lib/geocode";
import { getErrorMessage } from "@/utils/getErrorMessage";

interface DaySlot {
  day: string;
  openTime: string;
  closeTime: string;
  isAvailable: boolean;
}

const WEEK: DaySlot[] = [
  { day: "Monday", openTime: "09:00", closeTime: "18:00", isAvailable: true },
  { day: "Tuesday", openTime: "09:00", closeTime: "18:00", isAvailable: true },
  { day: "Wednesday", openTime: "09:00", closeTime: "18:00", isAvailable: true },
  { day: "Thursday", openTime: "09:00", closeTime: "18:00", isAvailable: true },
  { day: "Friday", openTime: "09:00", closeTime: "18:00", isAvailable: true },
  { day: "Saturday", openTime: "09:00", closeTime: "18:00", isAvailable: false },
  { day: "Sunday", openTime: "09:00", closeTime: "18:00", isAvailable: false },
];

const LOCATION_TYPES = ["geocode"];

interface AvailabilityEditorProps {
  submitLabel?: string;
  onSaved?: () => void;
  /** Setup always opens the calendar; the settings page can also pause bookings. */
  showBookingSwitch?: boolean;
}

/** Weekly hours, work location and travel radius for professionals who take their own bookings. */
export default function AvailabilityEditor({
  submitLabel = "Save changes",
  onSaved,
  showBookingSwitch = true,
}: AvailabilityEditorProps) {
  const { data: profileRes, isLoading } = useGetMyProfileQuery(undefined);
  const [savePro, { isLoading: isSaving }] = useCreateBusinessMutation();
  const pro = profileRes?.data?.roleRef;

  const [acceptsBookings, setAcceptsBookings] = useState(true);
  const [radius, setRadius] = useState("25");
  const [schedule, setSchedule] = useState<DaySlot[]>(WEEK);
  const [address, setAddress] = useState("");
  const [coords, setCoords] = useState<[number, number] | null>(null);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);

  // Fill the form once per profile so a background refetch never overwrites unsaved edits.
  useEffect(() => {
    if (!pro || typeof pro !== "object" || loadedFor === pro._id) return;
    setLoadedFor(pro._id);
    if (typeof pro.isIndependentAvailable === "boolean") setAcceptsBookings(pro.isIndependentAvailable);
    if (typeof pro.workingRadiusKm === "number") setRadius(String(pro.workingRadiusKm));
    if (Array.isArray(pro.independentAvailability) && pro.independentAvailability.length > 0) {
      const saved: any[] = pro.independentAvailability;
      setSchedule(
        WEEK.map((slot) => {
          const match = saved.find((s) => String(s.day).toLowerCase() === slot.day.toLowerCase());
          return match
            ? {
                day: slot.day,
                openTime: match.openTime || slot.openTime,
                closeTime: match.closeTime || slot.closeTime,
                isAvailable: match.isAvailable !== false,
              }
            : { ...slot, isAvailable: false };
        }),
      );
    }
    const [lng, lat] = pro.preferredLocation?.coordinates || [];
    if (lng || lat) {
      setCoords([lng, lat]);
      fastReverseGeocode(String(lat), String(lng)).then((text) => {
        if (text) setAddress(text);
      });
    }
  }, [pro, loadedFor]);

  const updateDay = (index: number, changes: Partial<DaySlot>) =>
    setSchedule((prev) => prev.map((slot, i) => (i === index ? { ...slot, ...changes } : slot)));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const openDays = schedule.filter((s) => s.isAvailable);
    if (openDays.length === 0) {
      toast.error("Please mark at least one day as available");
      return;
    }
    const invalid = openDays.find((s) => !s.openTime || !s.closeTime || s.openTime >= s.closeTime);
    if (invalid) {
      toast.error(`${invalid.day}: the closing time must be after the opening time`);
      return;
    }
    if (!coords) {
      toast.error("Please search and pick your work location from the list");
      return;
    }
    if (!(Number(radius) > 0)) {
      toast.error("Please enter how far you travel");
      return;
    }
    try {
      await savePro({
        isIndependentAvailable: showBookingSwitch ? acceptsBookings : true,
        workingRadiusKm: Number(radius),
        preferredLocation: { type: "Point", coordinates: coords },
        independentAvailability: schedule,
      }).unwrap();
      toast.success("Availability saved");
      onSaved?.();
    } catch (err: any) {
      toast.error(getErrorMessage(err, "Failed to save availability"));
    }
  };

  if (isLoading) {
    return (
      <div className="p-8 flex items-center justify-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading your availability...
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {showBookingSwitch && (
        <label className="flex items-center justify-between gap-4 rounded-xl border border-border bg-card p-4 cursor-pointer">
          <span>
            <span className="block font-medium text-sm">Accept bookings</span>
            <span className="block text-xs text-muted-foreground">
              Turn off to pause new bookings without losing your schedule
            </span>
          </span>
          <input
            type="checkbox"
            checked={acceptsBookings}
            onChange={(e) => setAcceptsBookings(e.target.checked)}
            className="h-4 w-4 accent-[#D99722]"
          />
        </label>
      )}

      <div className="rounded-xl border border-border bg-card p-4 grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="sm:col-span-2 space-y-1.5">
          <span className="text-xs font-semibold flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-[#D99722]" />
            Work location <span className="text-destructive">*</span>
          </span>
          <GooglePlacesInput
            placeholder="Search your city, area or address"
            value={address}
            types={LOCATION_TYPES}
            onPlaceSelectAction={(place) => {
              setAddress(place.address);
              setCoords([place.lng, place.lat]);
            }}
            onTextChange={(text) => {
              setAddress(text);
              setCoords(null);
            }}
          />
          <p className="text-[11px] text-muted-foreground">
            We look for clients and compatible workspaces around this point.
          </p>
        </div>
        <div className="space-y-1.5">
          <label htmlFor="working-radius" className="text-xs font-semibold block">
            Travel radius (km)
          </label>
          <input
            id="working-radius"
            type="number"
            min={1}
            max={200}
            value={radius}
            onChange={(e) => setRadius(e.target.value)}
            className="w-full h-11 rounded-xl border border-border bg-background px-3 text-sm outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
          />
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card divide-y divide-border">
        {schedule.map((slot, index) => (
          <div key={slot.day} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <label className="flex items-center gap-3 min-w-[140px] cursor-pointer">
              <input
                type="checkbox"
                checked={slot.isAvailable}
                onChange={(e) => updateDay(index, { isAvailable: e.target.checked })}
                className="h-4 w-4 accent-[#D99722]"
              />
              <span className="text-sm font-medium">{slot.day}</span>
            </label>
            {slot.isAvailable ? (
              <div className="flex items-center gap-2">
                <input
                  type="time"
                  aria-label={`${slot.day} start`}
                  value={slot.openTime}
                  onChange={(e) => updateDay(index, { openTime: e.target.value })}
                  className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
                />
                <span className="text-xs text-muted-foreground">to</span>
                <input
                  type="time"
                  aria-label={`${slot.day} end`}
                  value={slot.closeTime}
                  onChange={(e) => updateDay(index, { closeTime: e.target.value })}
                  className="rounded-lg border border-border bg-background px-3 py-1.5 text-sm"
                />
              </div>
            ) : (
              <span className="text-xs text-muted-foreground italic">Not available</span>
            )}
          </div>
        ))}
      </div>

      <button
        type="submit"
        disabled={isSaving}
        className="px-6 py-2.5 rounded-xl bg-[#D99722] hover:bg-[#C2841B] text-white text-sm font-semibold transition-colors cursor-pointer inline-flex items-center gap-2 disabled:opacity-50"
      >
        {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
        {submitLabel}
      </button>
    </form>
  );
}
