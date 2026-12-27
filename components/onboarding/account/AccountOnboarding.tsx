"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { Armchair, Check, Loader2, Scissors, Users } from "lucide-react";
import { useGetMyOnboardingQuery } from "@/features/onboarding/onboardingApi";
import AvailabilityEditor from "@/components/professional/AvailabilityEditor";
import { AccountType, getHomePath, resolveAccountType } from "@/utils/accountHome";
import { markOnboardingSkipped } from "@/utils/session";
import { getToken, getUser } from "@/utils/storage";
import CategoriesStep from "./CategoriesStep";
import CustomerStep from "./CustomerStep";
import FinishStep, { NextAction } from "./FinishStep";
import InvitationsStep from "./InvitationsStep";
import ProfileStep from "./ProfileStep";
import ServicesStep from "./ServicesStep";

interface OnboardingStep {
  key: string;
  label: string;
  done: boolean;
}

interface OnboardingStatus {
  accountType: AccountType;
  isComplete: boolean;
  nextStep: string | null;
  steps: OnboardingStep[];
  capabilities?: {
    isSalonOwner?: boolean;
    ownerProvidesServices?: boolean;
    memberships?: { salon?: { _id: string; name?: string }; staffRole?: string }[];
    canRentWorkspace?: boolean;
  };
}

const STEP_COPY: Record<string, { title: string; description: string }> = {
  age_group: {
    title: "Personalise your experience",
    description: "Two quick choices so we can show you the right services first.",
  },
  salon_membership: {
    title: "Join your salon",
    description: "Accept the invitation from the salon you work with.",
  },
  profile: { title: "Your profile", description: "This is what customers see when they find you." },
  categories: {
    title: "Your specialties",
    description: "Choose every category you work in. Missing one? Request it.",
  },
  services: {
    title: "Your first service",
    description: "Customers can only find you on Cloud Salon once you have at least one active service. Add it with a price and duration.",
  },
  availability: {
    title: "Availability and work location",
    description: "Set when you work, where, and how far you travel.",
  },
};

const FINISHED = "finished";

export default function AccountOnboarding() {
  const router = useRouter();
  const user = useSelector((state: { auth?: { user?: any } }) => state.auth?.user);
  const [hasToken, setHasToken] = useState(false);
  const [activeStep, setActiveStep] = useState<string | null>(null);

  useEffect(() => {
    if (getToken()) setHasToken(true);
    else router.replace("/login?redirect=/onboarding");
  }, [router]);

  const { data, isLoading, isError, refetch } = useGetMyOnboardingQuery(undefined, {
    skip: !hasToken,
    refetchOnMountOrArgChange: true,
  });
  const status: OnboardingStatus | undefined = data?.data;
  const account = user || (hasToken ? getUser() : null);
  const accountType = status?.accountType || resolveAccountType(account);
  const home = getHomePath({ ...(account || {}), accountType });
  const salonStepDone = status?.steps?.find((s) => s.key === "salon")?.done;

  // Resume where the account left off; after that the user moves through the steps in order.
  useEffect(() => {
    if (!status || activeStep) return;
    if (status.accountType === "salon_owner") {
      if (salonStepDone === false) router.replace("/onboarding/business/saloninfo");
      return;
    }
    setActiveStep(status.isComplete ? FINISHED : status.nextStep || FINISHED);
  }, [status, activeStep, salonStepDone, router]);

  if (!hasToken || isLoading || (status && accountType === "salon_owner" && !salonStepDone)) {
    return <Centered><Loader2 className="w-8 h-8 animate-spin text-[#D99722]" /></Centered>;
  }

  if (isError || !status) {
    return (
      <Centered>
        <p className="text-sm text-muted-foreground">We could not load your setup progress.</p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => refetch()}
            className="px-4 py-2 rounded-xl bg-[#D99722] text-white text-xs font-semibold cursor-pointer"
          >
            Try again
          </button>
          <Link href={home} className="px-4 py-2 rounded-xl border border-border text-xs font-semibold">
            Go to dashboard
          </Link>
        </div>
      </Centered>
    );
  }

  if (accountType === "salon_owner") {
    const isDone = (key: string) => status.steps.find((s) => s.key === key)?.done;
    const actions: NextAction[] = [
      {
        title: "Add your workspaces",
        description: "Chairs, stations and rooms that professionals can rent.",
        href: "/business/chairs-space",
        icon: Armchair,
        done: isDone("workspaces"),
      },
      ...(status.capabilities?.ownerProvidesServices
        ? [
            {
              title: "Add your services",
              description: "The services you personally offer to customers.",
              href: "/business/services",
              icon: Scissors,
              done: isDone("services"),
            },
          ]
        : []),
      {
        title: "Invite your team",
        description: "Professionals join your salon by accepting your invitation.",
        href: "/business/staff",
        icon: Users,
      },
    ];
    return (
      <Shell>
        <FinishStep
          title="Your salon is set up"
          description="Here is what to do next so customers and professionals can book you."
          actions={actions}
          homeHref={home}
        />
      </Shell>
    );
  }

  const goNext = (from: string) => {
    refetch();
    const index = status.steps.findIndex((s) => s.key === from);
    const following = status.steps.slice(index + 1).find((s) => !s.done);
    if (accountType === "customer") {
      router.replace("/services");
      return;
    }
    setActiveStep(following?.key || FINISHED);
    window.scrollTo({ top: 0 });
  };

  if (activeStep === FINISHED) {
    const openSteps = status.steps.filter((s) => !s.done);
    const isIndependent = accountType === "independent_professional";
    return (
      <Shell>
        {status.steps.length > 1 && (
          <StepNav steps={status.steps} active={null} onSelect={setActiveStep} />
        )}
        <FinishStep
          title={openSteps.length === 0 ? "You are ready to go" : "Almost there"}
          description={
            openSteps.length > 0
              ? `${openSteps.some((s) => s.key === "services") ? "You are not listed publicly until you add your first active service. " : ""}Still to do: ${openSteps.map((s) => s.label).join(", ")}. You can finish this any time from your dashboard.`
              : isIndependent
                ? "Customers can now find and book you. Need a place to work? Rent a workspace that fits your services, pay as you go."
                : accountType === "customer"
                  ? "We will show services that suit you first."
                  : "Customers can now find and book you through your salon."
          }
          actions={
            isIndependent
              ? [
                  {
                    title: "Find a compatible workspace",
                    description: "Hourly, session, daily, weekly or monthly rentals matched to your services.",
                    href: "/professional/workspace",
                    icon: Armchair,
                  },
                ]
              : []
          }
          homeHref={home}
        />
      </Shell>
    );
  }

  const step = activeStep || status.nextStep || "";
  const copy = STEP_COPY[step];
  const advance = () => goNext(step);

  return (
    <Shell>
      {status.steps.length > 1 && <StepNav steps={status.steps} active={step} onSelect={setActiveStep} />}
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight text-foreground">
          {copy?.title || status.steps.find((s) => s.key === step)?.label}
        </h1>
        {copy && <p className="text-sm text-muted-foreground">{copy.description}</p>}
      </div>

      {step === "age_group" && (
        <CustomerStep
          onDone={advance}
          onSkip={() => {
            markOnboardingSkipped(account?._id);
            router.replace(home);
          }}
        />
      )}
      {step === "salon_membership" && (
        <InvitationsStep memberships={status.capabilities?.memberships || []} onDone={advance} />
      )}
      {step === "profile" && <ProfileStep onDone={advance} />}
      {step === "categories" && <CategoriesStep onDone={advance} onSkip={advance} />}
      {step === "services" && (
        <ServicesStep
          showRadius={accountType === "independent_professional"}
          onDone={advance}
          onSkip={advance}
        />
      )}
      {step === "availability" && (
        <AvailabilityEditor showBookingSwitch={false} submitLabel="Save and finish" onSaved={advance} />
      )}

      {accountType !== "customer" && (
        <p className="text-xs text-muted-foreground">
          Your progress is saved after every step.{" "}
          <Link href={home} className="font-semibold text-[#D99722] hover:underline">
            Finish later
          </Link>
        </p>
      )}
    </Shell>
  );
}

function StepNav({
  steps,
  active,
  onSelect,
}: {
  steps: OnboardingStep[];
  active: string | null;
  onSelect: (key: string) => void;
}) {
  return (
    <ol className="flex flex-wrap gap-2" aria-label="Setup steps">
      {steps.map((step, index) => {
        const isActive = step.key === active;
        return (
          <li key={step.key}>
            <button
              type="button"
              aria-current={isActive ? "step" : undefined}
              onClick={() => onSelect(step.key)}
              className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-xs font-semibold transition-colors cursor-pointer ${
                isActive
                  ? "border-[#D99722] bg-[#D99722]/10 text-foreground"
                  : "border-border bg-card text-muted-foreground hover:text-foreground"
              }`}
            >
              <span
                className={`w-4.5 h-4.5 rounded-full flex items-center justify-center text-[10px] ${
                  step.done ? "bg-emerald-500 text-white" : isActive ? "bg-[#D99722] text-white" : "bg-muted"
                }`}
              >
                {step.done ? <Check className="w-3 h-3 stroke-[3]" /> : index + 1}
              </span>
              {step.label}
            </button>
          </li>
        );
      })}
    </ol>
  );
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground px-4 py-8 sm:py-12">
      <div className="max-w-2xl mx-auto space-y-6">
        <Link href="/" className="inline-block">
          <Image src="/icons/Light_Mode.png" alt="The Cloud Salon" width={160} height={44} className="h-10 w-auto object-contain block dark:hidden" />
          <Image src="/icons/Dark_Mode.png" alt="The Cloud Salon" width={160} height={44} className="h-10 w-auto object-contain hidden dark:block" />
        </Link>
        <div className="bg-card border border-border rounded-2xl p-5 sm:p-8 shadow-xs space-y-6">{children}</div>
      </div>
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center gap-4 p-6 text-center">
      {children}
    </div>
  );
}
