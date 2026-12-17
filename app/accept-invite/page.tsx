"use client";

import React, { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useDispatch } from "react-redux";
import { Loader2, UserCheck } from "lucide-react";
import { toast } from "sonner";
import { saveToken, saveRefreshToken, saveUser } from "@/utils/storage";
import { setCredentials } from "@/features/auth/authSlice";

function AcceptInviteContent() {
  const router = useRouter();
  const dispatch = useDispatch();
  const searchParams = useSearchParams();
  const tokenFromUrl = searchParams.get("token") || "";

  const [token, setToken] = useState(tokenFromUrl);
  const [hasExistingAccount, setHasExistingAccount] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token.trim()) {
      toast.error("Invitation token is required");
      return;
    }

    setSubmitting(true);
    try {
      const body: Record<string, string> = { token: token.trim() };
      if (!hasExistingAccount) {
        body.firstName = firstName.trim();
        body.lastName = lastName.trim();
        body.password = password;
      }

      const res = await fetch("/api/v1/staff/accept-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.message || "Failed to accept invitation");
        return;
      }

      const data = json?.data || {};
      if (data.accessToken) {
        saveToken(data.accessToken);
        if (data.refreshToken) saveRefreshToken(data.refreshToken);
        const userObj = {
          _id: data._id,
          email: data.email,
          role: data.role,
          roles: data.roles,
        };
        saveUser(userObj);
        dispatch(
          setCredentials({
            token: data.accessToken,
            refreshToken: data.refreshToken,
            user: userObj,
          }),
        );
      }

      toast.success("Invitation accepted! Welcome to Cloud Salon.");
      const staffRole = data.staff?.staffRole;
      if (staffRole === "manager" || staffRole === "receptionist") {
        router.push("/business/dashboard");
      } else {
        router.push("/professional/dashboard");
      }
    } catch {
      toast.error("Failed to accept invitation");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4 py-12">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border bg-card p-6 sm:p-8 shadow-lg space-y-5"
      >
        <div className="space-y-1 text-center">
          <div className="w-12 h-12 rounded-full bg-[#D99722]/15 text-[#D99722] flex items-center justify-center mx-auto mb-2">
            <UserCheck className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold">Accept Salon Invitation</h1>
          <p className="text-xs text-muted-foreground">
            Join your salon team on Cloud Salon.
          </p>
        </div>

        {!tokenFromUrl && (
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-muted-foreground">
              Invitation Token
            </label>
            <input
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="Paste your invitation token"
              className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
            />
          </div>
        )}

        <label className="flex items-center gap-2 text-xs text-muted-foreground cursor-pointer">
          <input
            type="checkbox"
            checked={hasExistingAccount}
            onChange={(e) => setHasExistingAccount(e.target.checked)}
          />
          I already have a Cloud Salon account with this email
        </label>

        {!hasExistingAccount && (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">
                  First Name
                </label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-muted-foreground">
                  Last Name
                </label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-medium text-muted-foreground">
                Password (min 8 characters)
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#D99722] hover:bg-[#c2851a] text-white py-2.5 text-sm font-semibold disabled:opacity-60 cursor-pointer"
        >
          {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
          Accept Invitation
        </button>
      </form>
    </div>
  );
}

export default function AcceptInvitePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center text-sm text-muted-foreground">
          Loading invitation...
        </div>
      }
    >
      <AcceptInviteContent />
    </Suspense>
  );
}
