"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useCreateChairRentalMutation } from "@/features/chairRental/chairRentalApi";
import { useGetSettingsQuery } from "@/features/setting/settingApi";
import { useDashboardAccount } from "@/components/dashboard/useDashboardAccount";
import { getErrorMessage } from "@/utils/getErrorMessage";
import {
  getPlanOffers,
  getRentalPeriod,
  getRentalPrice,
  PricedWorkspace,
  RentalPlan,
  validateRental,
} from "@/utils/workspacePlans";

interface Workspace extends PricedWorkspace {
  _id: string;
}

const inputClass =
  "w-full bg-accent/50 border border-border rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-foreground outline-none focus:ring-1 focus:ring-[#D99722]";
const primaryButtonClass =
  "w-full py-3 px-4 rounded-xl bg-[#D99722] hover:bg-[#C2841B] text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed";

/** Rental checkout for independent professionals; everyone else gets the right next step instead. */
export default function WorkspaceRentalPanel({ workspace }: { workspace: Workspace }) {
  const { token, accountType, isDeskStaff } = useDashboardAccount();
  const [isMounted, setIsMounted] = useState(false);
  useEffect(() => setIsMounted(true), []);

  if (!isMounted) return <div className="h-40 rounded-xl bg-accent/40 animate-pulse" />;

  const path = `/workspaces/${workspace._id}`;
  const signUpHref = `/register?type=independent_professional&redirect=${encodeURIComponent(path)}`;

  if (!token) {
    return (
      <Notice
        title="Rent this workspace"
        text="Workspaces are rented by independent professionals. Create a professional account, add your services and book the time you need."
      >
        <Link href={signUpHref} className={primaryButtonClass}>
          Sign up as independent professional <ArrowRight className="w-4 h-4" />
        </Link>
        <p className="text-xs text-muted-foreground text-center">
          Already have a professional account?{" "}
          <Link href={`/login?redirect=${encodeURIComponent(path)}`} className="text-[#D99722] font-semibold hover:underline">
            Log in
          </Link>
        </p>
      </Notice>
    );
  }

  if (accountType === "customer") {
    return (
      <Notice
        title="For independent professionals"
        text="You are signed in as a customer. To rent a workspace, change your account to independent professional and add your services."
      >
        <Link href="/customer/settings?tab=work" className={primaryButtonClass}>
          Become an independent professional
        </Link>
        <Link href="/services" className="block text-center text-xs font-semibold text-[#D99722] hover:underline">
          I want to book a service instead
        </Link>
      </Notice>
    );
  }

  if (accountType === "salon_owner" || isDeskStaff) {
    return (
      <Notice
        title="Salon account"
        text="Salon accounts list workspaces. Independent professionals rent them."
      >
        <Link href="/business/chairs-space" className={primaryButtonClass}>
          Manage my workspaces
        </Link>
      </Notice>
    );
  }

  if (accountType === "salon_professional") {
    return (
      <Notice
        title="Your salon provides your workspace"
        text="You work through a salon, so you do not need to rent a workspace yourself."
      />
    );
  }

  return <RentalForm workspace={workspace} />;
}

function Notice({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="space-y-3">
      <h3 className="text-sm font-bold text-foreground">{title}</h3>
      <p className="text-xs text-muted-foreground leading-relaxed">{text}</p>
      {children}
    </div>
  );
}

const COUNT_LABEL: Partial<Record<RentalPlan, string>> = {
  daily: "Number of days",
  weekly: "Number of weeks",
  monthly: "Number of months",
};

const tomorrow = () => {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

function RentalForm({ workspace }: { workspace: Workspace }) {
  const offers = getPlanOffers(workspace);
  const [plan, setPlan] = useState<RentalPlan>(offers[0]?.plan || "daily");
  const [date, setDate] = useState(tomorrow);
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("13:00");
  const [count, setCount] = useState(1);
  const [serverMessage, setServerMessage] = useState("");
  const { data: settingsRes } = useGetSettingsQuery(undefined);
  const [createRental, { isLoading }] = useCreateChairRentalMutation();

  const offer = offers.find((o) => o.plan === plan);
  if (!offer) {
    return (
      <Notice title="No price set" text="This salon has not set a price for this workspace yet, so it cannot be rented online." />
    );
  }

  const isTimed = plan === "hourly" || plan === "half_day";
  const selection = { plan, date, startTime, endTime, count };
  const problem = validateRental(selection, workspace.minBookingHours);
  const feePercentage = Number(settingsRes?.data?.platformFeePercentage?.customer) || 0;
  const price = getRentalPrice(offer, selection, feePercentage);
  const { end } = getRentalPeriod(selection);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (problem) {
      toast.error(problem);
      return;
    }
    setServerMessage("");
    const { start, end: endsAt } = getRentalPeriod(selection);
    try {
      const res = await createRental({
        chair: workspace._id,
        rentalPlan: plan,
        startDate: start.toISOString(),
        endDate: endsAt.toISOString(),
      }).unwrap();
      const checkoutUrl = res?.data?.checkoutUrl || res?.data?.paymentData?.url || res?.data?.paymentUrl;
      window.location.href = checkoutUrl || "/professional/workspace?tab=rentals";
    } catch (err: any) {
      const message = getErrorMessage(err, "The rental could not be created");
      setServerMessage(message);
      toast.error(message);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <fieldset className="space-y-2">
        <legend className="text-xs font-semibold text-foreground">Rental plan</legend>
        <div className="grid grid-cols-2 gap-2">
          {offers.map((item) => (
            <button
              key={item.plan}
              type="button"
              aria-pressed={item.plan === plan}
              onClick={() => {
                setPlan(item.plan);
                setCount(1);
                setServerMessage("");
              }}
              className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer ${
                item.plan === plan ? "border-[#D99722] bg-[#D99722]/10" : "border-border hover:border-[#D99722]/50"
              }`}
            >
              <span className="block text-xs font-semibold text-foreground">{item.label}</span>
              <span className="block text-[11px] text-muted-foreground">
                ${item.rate.toFixed(2)} / {item.unit}
              </span>
            </button>
          ))}
        </div>
      </fieldset>

      <label className="block space-y-1.5 text-xs font-semibold text-foreground">
        <span>{isTimed ? "Date" : "Start date"}</span>
        <input type="date" required min={tomorrow()} value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} />
      </label>

      {isTimed ? (
        <div className="grid grid-cols-2 gap-3">
          <label className="block space-y-1.5 text-xs font-semibold text-foreground">
            <span>From</span>
            <input type="time" required step={900} value={startTime} onChange={(e) => setStartTime(e.target.value)} className={inputClass} />
          </label>
          <label className="block space-y-1.5 text-xs font-semibold text-foreground">
            <span>Until</span>
            <input type="time" required step={900} value={endTime} onChange={(e) => setEndTime(e.target.value)} className={inputClass} />
          </label>
        </div>
      ) : (
        <label className="block space-y-1.5 text-xs font-semibold text-foreground">
          <span>{COUNT_LABEL[plan]}</span>
          <input
            type="number"
            required
            min={1}
            max={60}
            value={count}
            onChange={(e) => setCount(Math.min(60, Math.max(1, Math.floor(Number(e.target.value)) || 1)))}
            className={inputClass}
          />
        </label>
      )}

      <div className="p-4 rounded-xl bg-accent/30 border border-border space-y-2 text-xs">
        {problem ? (
          <p className="text-muted-foreground">{problem}.</p>
        ) : (
          <>
            {!isTimed && (
              <Row label="Last day">
                {end.toLocaleDateString("en-US", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" })}
              </Row>
            )}
            <Row label={`$${offer.rate.toFixed(2)} × ${price.units} ${offer.unit}${price.units === 1 ? "" : "s"}`}>
              ${price.subtotal.toFixed(2)}
            </Row>
            {price.fee > 0 && <Row label={`Platform fee (${feePercentage}%)`}>${price.fee.toFixed(2)}</Row>}
            <div className="border-t border-border pt-2 flex items-center justify-between text-sm font-bold text-foreground">
              <span>Total</span>
              <span className="text-lg text-[#D99722]">${price.total.toFixed(2)}</span>
            </div>
          </>
        )}
        <p className="text-[11px] text-muted-foreground">Times are the salon&apos;s local time. The workspace is held for 15 minutes while you pay.</p>
      </div>

      {serverMessage && (
        <div role="alert" className="p-3 rounded-xl border border-destructive/30 bg-destructive/5 text-xs text-foreground space-y-1.5">
          <p>{serverMessage}</p>
          <div className="flex gap-4 font-semibold text-[#D99722]">
            <Link href="/professional/services" className="hover:underline">My services</Link>
            <Link href="/professional/settings?tab=verification" className="hover:underline">Verification</Link>
          </div>
        </div>
      )}

      <button type="submit" disabled={isLoading || Boolean(problem)} className={primaryButtonClass}>
        {isLoading && <Loader2 className="w-4 h-4 animate-spin" />}
        {isLoading ? "Reserving..." : "Continue to payment"}
      </button>
    </form>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between text-muted-foreground">
      <span>{label}</span>
      <span className="font-semibold text-foreground">{children}</span>
    </div>
  );
}
