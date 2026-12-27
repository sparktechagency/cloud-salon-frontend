"use client";

import React, { useEffect, useState } from "react";
import { Users, MailPlus, Trash2, ShieldAlert, Loader2, SlidersHorizontal, X } from "lucide-react";
import { getToken } from "@/utils/storage";
import { toast } from "sonner";
import CustomSelect from "@/components/ui/CustomSelect";
import { useGetServiceByProfessionalQuery } from "@/features/profesional/profesionalApi";

type StaffRole = "manager" | "receptionist" | "employee";

interface WorkScheduleSlot {
  day: string;
  openTime: string;
  closeTime: string;
  isAvailable: boolean;
}

interface StaffMember {
  _id: string;
  email: string;
  staffRole: string;
  status: string;
  canWorkIndependently: boolean;
  assignedChair?: { _id: string; name?: string } | string | null;
  qualifiedServices?: Array<{ _id: string; name?: string } | string>;
  workSchedule?: WorkScheduleSlot[];
  permissions?: {
    canManageAppointments?: boolean;
    canManageWorkspaces?: boolean;
    canManageStaff?: boolean;
    canViewFinancials?: boolean;
  };
  user?: {
    _id?: string;
    firstName?: string;
    lastName?: string;
    email?: string;
  };
}

const DEFAULT_SCHEDULE: WorkScheduleSlot[] = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
].map((day) => ({
  day,
  openTime: "09:00",
  closeTime: "18:00",
  isAvailable: day !== "Sunday",
}));

export default function BusinessStaffPage() {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [email, setEmail] = useState("");
  const [staffRole, setStaffRole] = useState<StaffRole>("employee");
  const [canWorkIndependently, setCanWorkIndependently] = useState(true);
  const [chairs, setChairs] = useState<Array<{ _id: string; name: string }>>([]);
  const [editingMember, setEditingMember] = useState<StaffMember | null>(null);
  const [editChairId, setEditChairId] = useState("");
  const [editServiceIds, setEditServiceIds] = useState<string[]>([]);
  const [editSchedule, setEditSchedule] = useState<WorkScheduleSlot[]>(DEFAULT_SCHEDULE);
  const [savingConfig, setSavingConfig] = useState(false);

  // An employee is booked for the services on their own profile, so those are the ones to choose from.
  const memberUserId = editingMember?.user?._id;
  const { data: memberServicesRes } = useGetServiceByProfessionalQuery(
    { professionalId: memberUserId },
    { skip: !memberUserId }
  );
  const services: Array<{ _id: string; name: string }> =
    memberUserId && Array.isArray(memberServicesRes?.data) ? memberServicesRes.data : [];

  const fetchStaff = async () => {
    setLoading(true);
    try {
      const token = getToken();
      const [staffRes, chairsRes] = await Promise.all([
        fetch("/api/v1/staff/my-salon", {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch("/api/v1/chairs/my-chairs", {
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => null),
      ]);
      const json = await staffRes.json();
      if (staffRes.ok && json?.data) {
        setStaff(json.data);
      } else {
        setStaff([]);
      }
      if (chairsRes && chairsRes.ok) {
        const cJson = await chairsRes.json();
        setChairs(Array.isArray(cJson?.data) ? cJson.data : []);
      }
    } catch {
      toast.error("Failed to load salon staff");
    } finally {
      setLoading(false);
    }
  };

  const openConfigureModal = (member: StaffMember) => {
    setEditingMember(member);
    const chairId =
      typeof member.assignedChair === "object"
        ? member.assignedChair?._id || ""
        : member.assignedChair || "";
    setEditChairId(chairId);
    const qIds = (member.qualifiedServices || []).map((s) =>
      typeof s === "object" ? s._id : s,
    );
    setEditServiceIds(qIds);
    setEditSchedule(
      member.workSchedule && member.workSchedule.length > 0
        ? member.workSchedule
        : DEFAULT_SCHEDULE,
    );
  };

  const handleSaveConfig = async () => {
    if (!editingMember) return;
    setSavingConfig(true);
    try {
      const token = getToken();
      const res = await fetch(`/api/v1/staff/${editingMember._id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          assignedChair: editChairId || null,
          qualifiedServices: memberServicesRes
            ? editServiceIds.filter((id) => services.some((service) => service._id === id))
            : editServiceIds,
          workSchedule: editSchedule,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.message || "Failed to update staff configuration");
        return;
      }
      toast.success("Staff shift, station, and qualifications updated!");
      setEditingMember(null);
      fetchStaff();
    } catch {
      toast.error("Failed to save staff configuration");
    } finally {
      setSavingConfig(false);
    }
  };

  useEffect(() => {
    fetchStaff();
  }, []);

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const token = getToken();
      const res = await fetch("/api/v1/staff/invite", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          email: email.trim(),
          staffRole,
          canWorkIndependently,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.message || "Failed to send invitation");
        return;
      }
      toast.success("Staff invitation sent!");
      setEmail("");
      fetchStaff();
    } catch {
      toast.error("Failed to send invitation");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (id: string) => {
    try {
      const token = getToken();
      const res = await fetch(`/api/v1/staff/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.message || "Failed to remove staff");
        return;
      }
      toast.success("Staff member removed");
      setStaff((prev) => prev.filter((item) => item._id !== id));
    } catch {
      toast.error("Failed to remove staff");
    }
  };

  return (
    <div className="p-6 md:p-8 max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Users className="w-6 h-6 text-[#D99722]" />
            Team & Staff Management
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Invite managers, receptionists, and stylists via email. Managers and
            receptionists do not have access to financial data.
          </p>
        </div>
      </div>

      <form
        onSubmit={handleInvite}
        className="rounded-xl border bg-card p-5 grid grid-cols-1 md:grid-cols-4 gap-4 items-end"
      >
        <div className="md:col-span-2 space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Staff Email
          </label>
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="stylist@example.com"
            className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-xs font-medium text-muted-foreground">
            Role
          </label>
          <CustomSelect
            value={staffRole}
            onChange={(val) => setStaffRole(val as StaffRole)}
            options={[
              { value: "employee", label: "Salon Employee / Stylist" },
              { value: "manager", label: "Salon Manager (No Financials)" },
              { value: "receptionist", label: "Receptionist (No Financials)" },
            ]}
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#D99722] px-4 py-2 text-sm font-semibold text-white hover:bg-[#c2851a] disabled:opacity-60"
        >
          {submitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <MailPlus className="w-4 h-4" />
          )}
          Send Invite
        </button>

        {staffRole === "employee" && (
          <label className="md:col-span-4 flex items-center gap-2 text-xs text-muted-foreground">
            <input
              type="checkbox"
              checked={canWorkIndependently}
              onChange={(e) => setCanWorkIndependently(e.target.checked)}
            />
            Allow independent bookings outside salon shift hours
          </label>
        )}
      </form>

      <div className="rounded-xl border bg-card overflow-hidden">
        {loading ? (
          <div className="p-8 flex items-center justify-center text-sm text-muted-foreground gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            Loading staff members...
          </div>
        ) : staff.length === 0 ? (
          <div className="p-8 text-center text-sm text-muted-foreground">
            No staff members invited yet. Use the form above to invite your team.
          </div>
        ) : (
          <div className="divide-y">
            {staff.map((member) => (
              <div
                key={member._id}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div>
                  <p className="font-medium text-sm">
                    {member.user?.firstName
                      ? `${member.user.firstName} ${member.user.lastName || ""}`
                      : member.email}
                  </p>
                  <p className="text-xs text-muted-foreground">{member.email}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-600 capitalize">
                    {member.staffRole}
                  </span>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                      member.status === "active"
                        ? "bg-emerald-500/15 text-emerald-500 border border-emerald-500/30"
                        : member.status === "invited"
                          ? "bg-amber-500/15 text-amber-500 border border-amber-500/30"
                          : "bg-red-500/15 text-red-500 border border-red-500/30"
                    }`}
                  >
                    {member.status === "active"
                      ? "Accepted (Active)"
                      : member.status === "invited"
                        ? "Pending Invite"
                        : "Inactive"}
                  </span>
                  {!member.permissions?.canViewFinancials && (
                    <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] bg-slate-500/10 text-slate-600">
                      <ShieldAlert className="w-3 h-3" />
                      Financials Restricted
                    </span>
                  )}
                  {member.status === "invited" && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const token = getToken();
                          const res = await fetch(`/api/v1/staff/${member._id}/resend`, {
                            method: "POST",
                            headers: { Authorization: `Bearer ${token}` },
                          });
                          const json = await res.json();
                          if (!res.ok) {
                            toast.error(json?.message || "Failed to resend invite");
                            return;
                          }
                          toast.success("Invitation email resent!");
                        } catch {
                          toast.error("Failed to resend invite");
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-amber-500/30 text-amber-600 text-xs font-medium hover:bg-amber-500/10"
                      title="Resend invitation email"
                    >
                      Resend Invite
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => openConfigureModal(member)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-xs font-medium hover:bg-accent"
                    title="Configure shift, station & qualified services"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" />
                    Shift &amp; Station
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(member._id)}
                    className="p-1.5 rounded-lg text-destructive hover:bg-destructive/10"
                    title="Remove staff"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {editingMember && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-card border rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h2 className="text-lg font-bold">Configure Shift, Station &amp; Services</h2>
                <p className="text-xs text-muted-foreground">{editingMember.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="p-1 rounded-lg hover:bg-accent"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold">Assigned Station / Chair</label>
              <CustomSelect
                value={editChairId}
                onChange={(val) => setEditChairId(val)}
                options={[
                  { value: "", label: "Dynamic / Unassigned" },
                  ...chairs.map((c) => ({ value: c._id, label: c.name })),
                ]}
              />
            </div>

            {services.length > 0 && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold">
                  Services they do at your salon (leave all unchecked to allow every service on their profile)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-36 overflow-y-auto border rounded-lg p-3">
                  {services.map((srv) => (
                    <label key={srv._id} className="flex items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={editServiceIds.includes(srv._id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setEditServiceIds((prev) => [...prev, srv._id]);
                          } else {
                            setEditServiceIds((prev) => prev.filter((id) => id !== srv._id));
                          }
                        }}
                      />
                      <span>{srv.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
              <label className="text-xs font-semibold block">Weekly Shift Schedule</label>
              {editSchedule.map((slot, idx) => (
                <div key={slot.day} className="grid grid-cols-4 gap-2 items-center text-xs">
                  <label className="flex items-center gap-2 font-medium">
                    <input
                      type="checkbox"
                      checked={slot.isAvailable}
                      onChange={(e) => {
                        const next = [...editSchedule];
                        next[idx] = { ...next[idx], isAvailable: e.target.checked };
                        setEditSchedule(next);
                      }}
                    />
                    {slot.day}
                  </label>
                  <input
                    type="time"
                    value={slot.openTime}
                    disabled={!slot.isAvailable}
                    onChange={(e) => {
                      const next = [...editSchedule];
                      next[idx] = { ...next[idx], openTime: e.target.value };
                      setEditSchedule(next);
                    }}
                    className="rounded border bg-background px-2 py-1"
                  />
                  <input
                    type="time"
                    value={slot.closeTime}
                    disabled={!slot.isAvailable}
                    onChange={(e) => {
                      const next = [...editSchedule];
                      next[idx] = { ...next[idx], closeTime: e.target.value };
                      setEditSchedule(next);
                    }}
                    className="rounded border bg-background px-2 py-1"
                  />
                  <span className="text-muted-foreground">
                    {slot.isAvailable ? "On Shift" : "Off"}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t">
              <button
                type="button"
                onClick={() => setEditingMember(null)}
                className="px-4 py-2 rounded-lg border text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveConfig}
                disabled={savingConfig}
                className="px-4 py-2 rounded-lg bg-[#D99722] text-white text-xs font-semibold disabled:opacity-60"
              >
                {savingConfig ? "Saving..." : "Save Configuration"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
