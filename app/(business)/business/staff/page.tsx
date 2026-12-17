"use client";

import React, { useEffect, useState } from "react";
import { Users, MailPlus, Trash2, ShieldAlert, Loader2 } from "lucide-react";
import { getToken } from "@/utils/storage";
import { toast } from "sonner";

type StaffRole = "manager" | "receptionist" | "employee";

interface StaffMember {
  _id: string;
  email: string;
  staffRole: string;
  status: string;
  canWorkIndependently: boolean;
  permissions?: {
    canManageAppointments?: boolean;
    canManageWorkspaces?: boolean;
    canManageStaff?: boolean;
    canViewFinancials?: boolean;
  };
  user?: {
    firstName?: string;
    lastName?: string;
    email?: string;
  };
}

export default function BusinessStaffPage() {
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [email, setEmail] = useState("");
  const [staffRole, setStaffRole] = useState<StaffRole>("employee");
  const [canWorkIndependently, setCanWorkIndependently] = useState(true);

  const fetchStaff = async () => {
    setLoading(true);
    try {
      const token = getToken();
      const res = await fetch("/api/v1/staff/my-salon", {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = await res.json();
      if (res.ok && json?.data) {
        setStaff(json.data);
      } else {
        setStaff([]);
      }
    } catch {
      toast.error("Failed to load salon staff");
    } finally {
      setLoading(false);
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
          <select
            value={staffRole}
            onChange={(e) => setStaffRole(e.target.value as StaffRole)}
            className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
          >
            <option value="employee">Salon Employee / Stylist</option>
            <option value="manager">Salon Manager (No Financials)</option>
            <option value="receptionist">Receptionist (No Financials)</option>
          </select>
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
    </div>
  );
}
