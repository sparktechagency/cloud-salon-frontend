"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { useDispatch } from "react-redux";
import { toast } from "sonner";
import { useChangeAccountTypeMutation } from "@/features/onboarding/onboardingApi";
import { useDashboardAccount } from "@/components/dashboard/useDashboardAccount";
import { ACCOUNT_TYPE_LABELS, AccountType } from "@/utils/accountHome";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { startSession } from "@/utils/session";
import { getUser } from "@/utils/storage";

type WorkType = Exclude<AccountType, "customer">;

const OPTIONS: { type: WorkType; text: string }[] = [
  { type: "independent_professional", text: "Run your own business: your prices, your hours, and rent workspaces when you need them." },
  { type: "salon_professional", text: "Work through a salon. The salon sends you an invitation to join its team." },
  { type: "salon_owner", text: "List your salon and its workspaces, and manage a team. You can also provide services yourself." },
];

/** "Change how you work": switches the account type and continues in that type's setup. */
export default function ChangeAccountType() {
  const dispatch = useDispatch();
  const { account, accountType, isDeskStaff } = useDashboardAccount();
  const [selected, setSelected] = useState<WorkType | null>(null);
  const [changeType, { isLoading }] = useChangeAccountTypeMutation();

  const isCustomer = accountType === "customer";
  const lockedReason =
    account?.isSalonOwner === true
      ? "You own a salon, so this account stays a salon owner account. Contact support if you want to close the salon."
      : isDeskStaff
        ? "Your role is managed by the salon you work for."
        : "";

  const handleChange = async () => {
    if (!selected) return;
    const warning = isCustomer
      ? `Change this account to ${ACCOUNT_TYPE_LABELS[selected]}? It cannot be changed back to a customer account.`
      : `Change this account to ${ACCOUNT_TYPE_LABELS[selected]}?`;
    if (!confirm(warning)) return;
    try {
      const res = await changeType({ accountType: selected }).unwrap();
      await startSession(dispatch, { ...(getUser() || {}), ...(res?.data || {}), accountType: selected });
      // Full load: the menu, cached data and middleware cookie all belong to the old account type.
      window.location.assign("/onboarding");
    } catch (err: any) {
      toast.error(getErrorMessage(err, "Your account type could not be changed"));
    }
  };

  return (
    <div className="space-y-5">
      <div className="border-b border-border pb-3">
        <h2 className="text-xl sm:text-2xl font-bold text-foreground">
          {isCustomer ? "Work on Cloud Salon" : "Change how you work"}
        </h2>
        <p className="text-xs text-muted-foreground mt-0.5">
          {accountType && `Your account now: ${ACCOUNT_TYPE_LABELS[accountType]}. `}
          Your login, bookings and messages stay the same.
        </p>
      </div>

      {lockedReason ? (
        <p className="p-4 rounded-lg border border-border bg-accent/40 text-sm text-foreground">{lockedReason}</p>
      ) : (
        <>
          <div className="space-y-3">
            {OPTIONS.filter((option) => option.type !== accountType).map((option) => (
              <button
                key={option.type}
                type="button"
                aria-pressed={selected === option.type}
                onClick={() => setSelected(option.type)}
                className={`w-full p-4 rounded-lg border text-left transition-colors cursor-pointer ${
                  selected === option.type ? "border-primary bg-primary/10" : "border-border hover:border-primary/50"
                }`}
              >
                <span className="block text-sm font-semibold text-foreground">{ACCOUNT_TYPE_LABELS[option.type]}</span>
                <span className="block text-xs text-muted-foreground mt-0.5">{option.text}</span>
              </button>
            ))}
          </div>
          <button
            type="button"
            disabled={!selected || isLoading}
            onClick={handleChange}
            className="px-6 py-3 rounded-sm bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-medium cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-2"
          >
            {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
            Change and continue setup
          </button>
        </>
      )}
    </div>
  );
}
