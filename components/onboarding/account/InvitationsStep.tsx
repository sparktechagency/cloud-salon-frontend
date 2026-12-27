"use client";

import { Building2, Loader2, MailQuestion, RefreshCw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { toast } from "sonner";
import { useGetMyInvitationsQuery, useRespondToInvitationMutation } from "@/features/staff/staffApi";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { startSession } from "@/utils/session";
import { getHomePath, isSalonDeskStaff } from "@/utils/accountHome";
import { getUser } from "@/utils/storage";
import { StepActions } from "./StepShell";

interface Invitation {
  _id: string;
  salon?: { _id: string; name?: string; logo?: string; address?: { city?: string; state?: string } };
  staffRole?: string;
  inviteExpiresAt?: string;
}

interface Membership {
  salon?: { _id: string; name?: string };
  staffRole?: string;
}

/** Pending invitations with accept / decline. Also used on the dashboard. */
export function InvitationList({ invitations, onAccepted }: { invitations: Invitation[]; onAccepted?: () => void }) {
  const dispatch = useDispatch();
  const router = useRouter();
  const [respond, { isLoading, originalArgs }] = useRespondToInvitationMutation();

  const handle = async (invitation: Invitation, action: "accept" | "decline") => {
    if (action === "decline" && !confirm(`Decline the invitation from ${invitation.salon?.name || "this salon"}?`)) return;
    try {
      const res = await respond({ id: invitation._id, action }).unwrap();
      if (action === "decline") {
        toast.info("Invitation declined");
        return;
      }
      // Accepting changes the account's roles, so the API returns fresh tokens.
      const user = await startSession(dispatch, { ...(getUser() || {}), ...(res?.data || {}) });
      toast.success(`Welcome to ${invitation.salon?.name || "the team"}!`);
      if (isSalonDeskStaff(user)) router.replace(getHomePath(user));
      else onAccepted?.();
    } catch (err: any) {
      toast.error(getErrorMessage(err, "Could not update the invitation"));
    }
  };

  return (
    <ul className="space-y-3">
      {invitations.map((invitation) => {
        const isBusy = isLoading && (originalArgs as any)?.id === invitation._id;
        const place = [invitation.salon?.address?.city, invitation.salon?.address?.state].filter(Boolean).join(", ");
        return (
          <li
            key={invitation._id}
            className="p-4 rounded-xl border border-border bg-card flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="flex items-center gap-3 min-w-0">
              <span className="w-11 h-11 rounded-xl bg-accent border border-border overflow-hidden flex items-center justify-center shrink-0">
                {invitation.salon?.logo ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={invitation.salon.logo} alt="" className="w-full h-full object-cover" />
                ) : (
                  <Building2 className="w-5 h-5 text-[#D99722]" />
                )}
              </span>
              <div className="min-w-0">
                <p className="font-semibold text-sm truncate">{invitation.salon?.name || "Salon"}</p>
                <p className="text-xs text-muted-foreground capitalize">
                  {[invitation.staffRole === "employee" ? "Professional" : invitation.staffRole, place]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {invitation.inviteExpiresAt && (
                  <p className="text-[11px] text-muted-foreground">
                    Expires {new Date(invitation.inviteExpiresAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </p>
                )}
              </div>
            </div>
            <div className="flex gap-2 shrink-0">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => handle(invitation, "accept")}
                className="px-4 py-2 rounded-xl bg-[#D99722] hover:bg-[#C2841B] text-white text-xs font-semibold cursor-pointer disabled:opacity-60 inline-flex items-center gap-1.5"
              >
                {isBusy && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Accept
              </button>
              <button
                type="button"
                disabled={isLoading}
                onClick={() => handle(invitation, "decline")}
                className="px-4 py-2 rounded-xl border border-border hover:bg-accent text-xs font-semibold cursor-pointer disabled:opacity-60"
              >
                Decline
              </button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default function InvitationsStep({
  memberships,
  onDone,
}: {
  memberships: Membership[];
  onDone: () => void;
}) {
  const email = useSelector((state: { auth?: { user?: any } }) => state.auth?.user?.email);
  const { data, isLoading, isFetching, isError, refetch } = useGetMyInvitationsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });
  const invitations: Invitation[] = Array.isArray(data?.data) ? data.data : [];

  if (isLoading) return <div className="h-32 rounded-xl bg-accent/40 animate-pulse" />;

  return (
    <div className="space-y-4">
      {memberships.length > 0 && (
        <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 text-sm">
          You are part of{" "}
          <span className="font-semibold">
            {memberships.map((m) => m.salon?.name).filter(Boolean).join(", ") || "your salon"}
          </span>
          .
        </div>
      )}

      {invitations.length > 0 ? (
        <InvitationList invitations={invitations} onAccepted={onDone} />
      ) : memberships.length === 0 ? (
        <div className="p-6 rounded-xl border border-dashed border-border text-center space-y-3">
          <MailQuestion className="w-9 h-9 mx-auto text-[#D99722]" />
          <h3 className="font-semibold text-sm">{isError ? "Invitations could not be loaded" : "No invitation yet"}</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto leading-relaxed">
            Salon professionals join by invitation. Ask your salon owner or manager to invite{" "}
            {email ? <span className="font-semibold text-foreground break-all">{email}</span> : "your email address"} from
            their Team &amp; Staff page. The invitation will then appear here.
          </p>
          <button
            type="button"
            onClick={() => refetch()}
            disabled={isFetching}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-border hover:bg-accent text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isFetching ? "animate-spin" : ""}`} />
            Check again
          </button>
        </div>
      ) : null}

      <StepActions
        onClick={onDone}
        label={memberships.length > 0 ? "Continue" : "Continue with my profile"}
      />
      {memberships.length === 0 && (
        <p className="text-[11px] text-muted-foreground">
          You can prepare your profile while you wait. Customers can book you after you join a salon.
        </p>
      )}
    </div>
  );
}
