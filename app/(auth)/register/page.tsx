"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { toast } from "sonner";
import {
  ArrowLeft,
  Building2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LucideIcon,
  Mail,
  Scissors,
  User,
  UserCheck,
} from "lucide-react";
import { Suspense, useState, useEffect } from "react";
import { AccountType, normalizeAccountType, safeRedirect } from "@/utils/accountHome";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { useSignUpMutation } from "@/features/auth/authApi";

const ACCOUNT_TYPES: {
  value: AccountType;
  label: string;
  description: string;
  icon: LucideIcon;
}[] = [
  {
    value: "customer",
    label: "Customer",
    description: "Book beauty and grooming services for yourself or your family.",
    icon: User,
  },
  {
    value: "independent_professional",
    label: "Independent Professional",
    description: "Run your own business: set your prices and hours, rent a workspace when you need one.",
    icon: Scissors,
  },
  {
    value: "salon_professional",
    label: "Salon Professional",
    description: "Work through a salon. You join your salon by accepting its invitation.",
    icon: UserCheck,
  },
  {
    value: "salon_owner",
    label: "Salon Owner",
    description: "List your salon and workspaces, manage your team and bookings.",
    icon: Building2,
  },
];

const registerSchema = z.object({
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  email: z
    .string()
    .min(1, "Email is required")
    .email("Please enter a valid email address"),
  accountType: z.enum(["customer", "independent_professional", "salon_professional", "salon_owner"]),
  password: z
    .string()
    .min(1, "Password is required")
    .min(8, "Password must be at least 8 characters"),
  agreeTerms: z.boolean().refine((val) => val === true, {
    message: "You must agree to the Terms and Conditions",
  }),
});

type RegisterFormValues = z.infer<typeof registerSchema>;

function RegisterFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  // ?type= is the current parameter, ?role= keeps older links working
  const presetType = normalizeAccountType(searchParams.get("type") || searchParams.get("role"));
  const redirect = safeRedirect(searchParams.get("redirect") || searchParams.get("callbackUrl"));

  const [showPassword, setShowPassword] = useState(false);
  const [signUp, { isLoading }] = useSignUpMutation();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      firstName: "",
      lastName: "",
      email: "",
      accountType: presetType || "customer",
      password: "",
      agreeTerms: false,
    },
  });

  const selectedType = watch("accountType");

  useEffect(() => {
    if (presetType) setValue("accountType", presetType);
  }, [presetType, setValue]);

  const onSubmit = async (data: RegisterFormValues) => {
    try {
      const res = await signUp({
        firstName: data.firstName.trim(),
        lastName: data.lastName.trim(),
        email: data.email.trim(),
        password: data.password,
        accountType: data.accountType,
      }).unwrap();
      toast.success(
        res?.message ||
          "Account created successfully. Please verify your email.",
      );
      const params = new URLSearchParams({ email: data.email.trim(), type: data.accountType });
      if (redirect) params.set("redirect", redirect);
      router.push(`/verify-email?${params.toString()}`);
    } catch (err: unknown) {
      toast.error(
        getErrorMessage(err as any, "Failed to create account. Please try again."),
      );
    }
  };

  return (
    <div className="max-w-md mx-auto w-full space-y-5">
      <Link
        href="/login"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-[#D99722] transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Login
      </Link>

      <div className="space-y-3">
        {/* <Link href="/" className="inline-block group">
          <Image
            src="/icons/Light_Mode.png"
            alt="Cloud Salon Logo"
            width={160}
            height={44}
            className="h-10 w-auto object-contain block dark:hidden transition-transform group-hover:scale-102"
          />
          <Image
            src="/icons/Dark_Mode.png"
            alt="Cloud Salon Logo"
            width={160}
            height={44}
            className="h-10 w-auto object-contain hidden dark:block transition-transform group-hover:scale-102"
          />
        </Link> */}
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Create your account
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Join The Cloud Salon to book appointments or elevate your beauty
            career.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        {/* Account type */}
        <div className="space-y-1.5 text-left">
          <span id="account-type-label" className="text-xs font-bold text-foreground block">
            I am joining as
          </span>
          <div
            className="grid grid-cols-1 sm:grid-cols-2 gap-2 sm:gap-2.5"
            role="radiogroup"
            aria-labelledby="account-type-label"
          >
            {ACCOUNT_TYPES.map((type) => {
              const isSelected = selectedType === type.value;
              const Icon = type.icon;
              return (
                <button
                  key={type.value}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setValue("accountType", type.value, { shouldValidate: true })}
                  className={`p-3 rounded-xl border flex items-start gap-2.5 text-left cursor-pointer select-none transition-colors duration-150 ${
                    isSelected
                      ? "border-[#D99722] bg-[#D99722]/10 text-foreground"
                      : "border-border bg-card hover:bg-accent/50 text-foreground"
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 mt-0.5 shrink-0 ${isSelected ? "text-[#D99722]" : "text-muted-foreground"}`}
                  />
                  <span className="space-y-0.5">
                    <span className="block font-semibold text-xs sm:text-sm">{type.label}</span>
                    <span className="block text-[11px] leading-snug text-muted-foreground">
                      {type.description}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          {selectedType === "salon_professional" && (
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Use the email address your salon will invite. If you already received an invitation
              link, open that link instead.
            </p>
          )}
          {errors.accountType && (
            <p className="text-destructive text-[11px] font-medium mt-1">
              {errors.accountType.message}
            </p>
          )}
        </div>

        {/* First & Last Name */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5 text-left">
            <label className="text-xs font-bold text-foreground block">
              First name
            </label>
            <input
              type="text"
              placeholder="First name"
              {...register("firstName")}
              className={`w-full px-3.5 py-3 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 ${
                errors.firstName
                  ? "border-destructive bg-destructive/10 focus:ring-destructive/30"
                  : "border-border bg-card text-foreground focus:border-[#D99722] focus:ring-[#D99722]/20"
              }`}
            />
            {errors.firstName && (
              <p className="text-destructive text-[11px] font-medium mt-1">
                {errors.firstName.message}
              </p>
            )}
          </div>

          <div className="space-y-1.5 text-left">
            <label className="text-xs font-bold text-foreground block">
              Last name
            </label>
            <input
              type="text"
              placeholder="Last name"
              {...register("lastName")}
              className={`w-full px-3.5 py-3 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 ${
                errors.lastName
                  ? "border-destructive bg-destructive/10 focus:ring-destructive/30"
                  : "border-border bg-card text-foreground focus:border-[#D99722] focus:ring-[#D99722]/20"
              }`}
            />
            {errors.lastName && (
              <p className="text-destructive text-[11px] font-medium mt-1">
                {errors.lastName.message}
              </p>
            )}
          </div>
        </div>

        {/* Email Field */}
        <div className="space-y-1.5 text-left">
          <label className="text-xs font-bold text-foreground block">
            Email address
          </label>
          <div className="relative">
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none">
              <Mail className="w-4 h-4" />
            </div>
            <input
              type="email"
              placeholder="you@example.com"
              {...register("email")}
              className={`w-full pl-10 pr-3.5 py-3 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 ${
                errors.email
                  ? "border-destructive bg-destructive/10 focus:ring-destructive/30"
                  : "border-border bg-card text-foreground focus:border-[#D99722] focus:ring-[#D99722]/20"
              }`}
            />
          </div>
          {errors.email && (
            <p className="text-destructive text-[11px] font-medium mt-1">
              {errors.email.message}
            </p>
          )}
        </div>

        {/* Password Field */}
        <div className="space-y-1.5 text-left">
          <label className="text-xs font-bold text-foreground block">
            Password
          </label>
          <div className="relative">
            <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none">
              <Lock className="w-4 h-4" />
            </div>
            <input
              type={showPassword ? "text" : "password"}
              placeholder="At least 8 characters"
              {...register("password")}
              className={`w-full pl-10 pr-10 py-3 rounded-xl border text-sm transition-all focus:outline-none focus:ring-2 ${
                errors.password
                  ? "border-destructive bg-destructive/10 focus:ring-destructive/30"
                  : "border-border bg-card text-foreground focus:border-[#D99722] focus:ring-[#D99722]/20"
              }`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors p-1.5 rounded-lg cursor-pointer flex items-center justify-center"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
          {errors.password && (
            <p className="text-destructive text-[11px] font-medium mt-1">
              {errors.password.message}
            </p>
          )}
        </div>

        {/* Terms and Conditions Checkbox */}
        <div className="space-y-1 text-left pt-1">
          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              {...register("agreeTerms")}
              className="w-4 h-4 mt-0.5 rounded border-border text-[#D99722] accent-[#D99722] focus:ring-[#D99722]/20 cursor-pointer shrink-0"
            />
            <span className="text-xs text-muted-foreground leading-relaxed">
              I agree to the{" "}
              <Link
                href="/terms"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#D99722] font-semibold hover:underline"
              >
                Terms and Conditions
              </Link>
            </span>
          </label>
          {errors.agreeTerms && (
            <p className="text-destructive text-[11px] font-medium">
              {errors.agreeTerms.message}
            </p>
          )}
        </div>

        <button
          type="submit"
          disabled={isSubmitting || isLoading}
          className="w-full py-3.5 bg-[#D99722] hover:bg-[#C2841B] active:scale-[0.99] text-white font-bold rounded-xl shadow-lg shadow-[#D99722]/20 transition-all text-sm cursor-pointer flex items-center justify-center gap-2 mt-3 disabled:opacity-70"
        >
          {isLoading || isSubmitting ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            "Create Account"
          )}
        </button>
      </form>

      <p className="text-xs text-center text-muted-foreground pt-1">
        Already have an account?{" "}
        <Link
          href={redirect ? `/login?redirect=${encodeURIComponent(redirect)}` : "/login"}
          className="text-[#D99722] font-bold hover:underline"
        >
          Log In
        </Link>
      </p>

      {/* How It Works Discovery Link */}
      <div className="pt-3 border-t border-border/60 text-center">
        <Link
          href="/how-it-works"
          className="text-xs text-[#D99722] font-semibold hover:underline"
        >
          Learn more about The Cloud Salon
        </Link>
      </div>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={<div className="text-center py-10">Loading signup form...</div>}
    >
      <RegisterFormContent />
    </Suspense>
  );
}
