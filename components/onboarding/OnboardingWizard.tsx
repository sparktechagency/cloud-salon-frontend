"use client";

import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useRouter, useParams } from "next/navigation";
import { toast } from "sonner";
import { ArrowLeft, ArrowRight, CheckCircle2, Loader2, Sparkles } from "lucide-react";
import { useCreateSalonMutation } from "@/features/salon/salonApi";
import { useUploadMutation } from "@/features/upload/uploadApi";
import { useGetMyOnboardingQuery } from "@/features/onboarding/onboardingApi";
import { useGetMyProfileQuery } from "@/features/profile/profileApi";
import { useGetAllCategoryQuery } from "@/features/category/category";
import { setUser } from "@/features/auth/authSlice";
import { useOpenCategoryRequests } from "@/components/shared/CategoryPicker";
import { getHomePath, isSalonDeskStaff, resolveAccountType } from "@/utils/accountHome";
import { getErrorMessage } from "@/utils/getErrorMessage";
import { getToken, getUser } from "@/utils/storage";

import OnboardingHeaderTimeline from "./OnboardingHeaderTimeline";
import OnboardingSidebarGraphic from "./OnboardingSidebarGraphic";
import StepSalonInfo from "./steps/StepSalonInfo";
import StepCategory from "./steps/StepCategory";
import StepContact from "./steps/StepContact";
import StepAddress from "./steps/StepAddress";
import StepSchedule from "./steps/StepSchedule";
import StepMedia from "./steps/StepMedia";

const STEP_SLUGS = ["saloninfo", "category", "contact", "address", "schedule", "media"];

const getStepUrl = (stepNumber: number) => {
  const stepsSlice = STEP_SLUGS.slice(0, stepNumber);
  return `/onboarding/business/${stepsSlice.join("+")}`;
};

const draftKey = () => `salon-onboarding-draft:${getUser()?._id || "me"}`;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const isWebUrl = (value: string) => {
  try {
    return /^https?:$/.test(new URL(value).protocol);
  } catch {
    return false;
  }
};

/** Salon owner setup. Independent professionals can also open it to add a salon. */
export default function OnboardingWizard() {
  const router = useRouter();
  const dispatch = useDispatch();
  const params = useParams();

  // User Profile & Salon Owner Status Check
  const user = useSelector((state: { auth?: { token?: string | null; user?: any } }) => state.auth?.user);
  const { data: profileResponse, isLoading: isProfileLoading } = useGetMyProfileQuery(undefined, { skip: !user });

  const profileData = profileResponse?.data;
  const { data: onboardingRes, isLoading: isStatusLoading } = useGetMyOnboardingQuery(undefined, { skip: !user });
  // Ask for the salon itself: the owner flag alone would send an owner without a salon round in circles.
  const hasSalon = onboardingRes?.data
    ? Boolean(onboardingRes.data.capabilities?.salonId)
    : Boolean(profileData?.isSalonOwner ?? user?.isSalonOwner);
  const account = profileData ? { ...user, ...profileData } : user;
  const accountType = resolveAccountType(account);
  const canCreateSalon =
    !isSalonDeskStaff(account) && (accountType === "salon_owner" || accountType === "independent_professional");
  const home = getHomePath(account);

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login?redirect=/onboarding/business/saloninfo");
      return;
    }
    if (!user || isProfileLoading || isStatusLoading) return;
    // Salon already exists, or this account type has a different setup.
    if (hasSalon || !canCreateSalon) router.replace("/onboarding");
  }, [user, hasSalon, canCreateSalon, isProfileLoading, isStatusLoading, router]);

  const { data: categoriesRes } = useGetAllCategoryQuery({ entityType: "salon", limit: 200 });
  const { awaitingReview } = useOpenCategoryRequests("salon");

  // Parse step from URL path parameter (e.g. saloninfo+category+contact)
  const getStepFromParams = (): number => {
    const rawSlug = params?.slug;
    const slugStr = Array.isArray(rawSlug)
      ? decodeURIComponent(rawSlug.join("/"))
      : decodeURIComponent(rawSlug || "");

    if (!slugStr) {
      return 1;
    }

    const stepsInUrl = slugStr.split("+").map((s) => s.trim().toLowerCase());
    const lastSlug = stepsInUrl[stepsInUrl.length - 1];
    const foundIndex = STEP_SLUGS.indexOf(lastSlug);

    if (foundIndex >= 0) {
      return foundIndex + 1;
    }

    return 1;
  };

  const [currentStep, setCurrentStep] = useState<number>(getStepFromParams);

  // Step Transition Loading State
  const [isStepLoading, setIsStepLoading] = useState<boolean>(false);
  const [loadingDirection, setLoadingDirection] = useState<"next" | "prev" | "navigate">("next");

  const [createSalon, { isLoading: isSubmitting }] = useCreateSalonMutation();
  const [uploadMedia, { isLoading: isUploading }] = useUploadMutation();

  // Form State
  const [formData, setFormData] = useState({
    name: "",
    categories: [] as string[],
    subCategories: [] as string[],
    ownerProvidesServices: true,
    description: "",
    email: "",
    phone: "",
    website: "",
    instagram: "",
    facebook: "",
    tiktok: "",
    line1: "",
    line2: "",
    city: "",
    state: "",
    postalCode: "",
    country: "",
    longitude: null as number | null,
    latitude: null as number | null,
    logo: "",
    photos: [] as string[],
    availability: [
      { day: "Monday", openTime: "09:00", closeTime: "19:00", isAvailable: true },
      { day: "Tuesday", openTime: "09:00", closeTime: "19:00", isAvailable: true },
      { day: "Wednesday", openTime: "09:00", closeTime: "19:00", isAvailable: true },
      { day: "Thursday", openTime: "09:00", closeTime: "19:00", isAvailable: true },
      { day: "Friday", openTime: "09:00", closeTime: "19:00", isAvailable: true },
      { day: "Saturday", openTime: "09:00", closeTime: "19:00", isAvailable: true },
      { day: "Sunday", openTime: "00:00", closeTime: "00:00", isAvailable: false },
    ],
  });

  const [errors, setErrors] = useState<Record<string, string>>({});

  // Sync step from URL parameter changes (browser back/forward & refresh)
  useEffect(() => {
    setCurrentStep(getStepFromParams());
  }, [params?.slug]);

  // Keep an unfinished form on this device so owners can resume it.
  const [isDraftLoaded, setIsDraftLoaded] = useState(false);
  useEffect(() => {
    try {
      localStorage.removeItem("salon_onboarding_formData");
      const saved = JSON.parse(localStorage.getItem(draftKey()) || "null");
      if (saved && typeof saved === "object") setFormData((prev) => ({ ...prev, ...saved }));
    } catch {}
    setIsDraftLoaded(true);
  }, []);

  useEffect(() => {
    if (!isDraftLoaded) return;
    try {
      localStorage.setItem(draftKey(), JSON.stringify(formData));
    } catch {}
  }, [formData, isDraftLoaded]);

  const handleLocationSelect = (data: {
    lat: number;
    lng: number;
    line1?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
  }) => {
    setFormData((prev) => ({
      ...prev,
      latitude: Number(data.lat.toFixed(6)),
      longitude: Number(data.lng.toFixed(6)),
      line1: data.line1 || prev.line1,
      city: data.city || prev.city,
      state: data.state || prev.state,
      postalCode: data.postalCode || prev.postalCode,
      country: data.country || prev.country,
    }));
  };

  // Multiple Photos Upload
  const handleMultiplePhotosUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const fileArray = Array.from(files);
    const newUploadedUrls: string[] = [];

    toast.info(`Uploading ${fileArray.length} image(s)...`);

    for (const file of fileArray) {
      const uploadFormData = new FormData();
      uploadFormData.append("image", file);
      try {
        const res = await uploadMedia(uploadFormData).unwrap();
        const url = res?.data?.images?.[0];
        if (url) {
          newUploadedUrls.push(url);
        }
      } catch (err) {
        console.error("Failed to upload image file:", file.name, err);
      }
    }

    if (newUploadedUrls.length > 0) {
      setFormData((prev) => ({
        ...prev,
        photos: [...prev.photos, ...newUploadedUrls],
        logo: prev.logo || newUploadedUrls[0],
      }));
      toast.success(`${newUploadedUrls.length} image(s) uploaded successfully!`);
    } else {
      toast.error("Failed to upload selected images.");
    }
  };

  const handleRemovePhoto = (url: string) => {
    setFormData((prev) => ({
      ...prev,
      photos: prev.photos.filter((p) => p !== url),
    }));
  };

  const handleAvailabilityToggle = (index: number) => {
    setFormData((prev) => {
      const updated = [...prev.availability];
      updated[index] = {
        ...updated[index],
        isAvailable: !updated[index].isAvailable,
      };
      return { ...prev, availability: updated };
    });
  };

  const handleAvailabilityTimeChange = (
    index: number,
    field: "openTime" | "closeTime",
    value: string
  ) => {
    setFormData((prev) => {
      const updated = [...prev.availability];
      updated[index] = {
        ...updated[index],
        [field]: value,
      };
      return { ...prev, availability: updated };
    });
  };

  const getStepErrors = (step: number) => {
    const newErrors: Record<string, string> = {};

    if (step === 1) {
      if (!formData.name.trim()) newErrors.name = "Salon Name is required";
      if (!formData.description.trim()) newErrors.description = "Salon Description is required";
    } else if (step === 2) {
      if (formData.categories.length === 0 && awaitingReview.length === 0) {
        newErrors.categories = "Choose at least one category, or request a new one";
      }
    } else if (step === 3) {
      if (!EMAIL_PATTERN.test(formData.email.trim())) newErrors.email = "Enter a valid contact email";
      if (!formData.phone.trim()) newErrors.phone = "Phone number is required";
      if (formData.website.trim() && !isWebUrl(formData.website.trim())) {
        newErrors.website = "Enter a full link starting with https://";
      }
    } else if (step === 4) {
      if (!formData.line1.trim()) {
        newErrors.line1 = "Enter your address in Address Line 1";
      } else if (formData.latitude === null || formData.longitude === null) {
        newErrors.line1 = "Choose an address from the list, or click the map to set the pin";
      }
      if (!formData.city.trim()) newErrors.city = "City is required";
      if (!formData.state.trim()) newErrors.state = "State or region is required";
      if (!formData.postalCode.trim()) newErrors.postalCode = "Postal code is required";
      if (!formData.country.trim()) newErrors.country = "Country is required";
    }
    return newErrors;
  };

  // Once errors are showing, drop each one as soon as its field is fixed.
  useEffect(() => {
    setErrors((prev) => {
      const shown = Object.keys(prev);
      if (shown.length === 0) return prev;
      const current = getStepErrors(currentStep);
      return Object.fromEntries(shown.filter((key) => current[key]).map((key) => [key, current[key]]));
    });
  }, [formData, currentStep]);

  const validateStep = (step: number) => {
    const newErrors = getStepErrors(step);
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNextStep = () => {
    if (isStepLoading) return;
    if (validateStep(currentStep)) {
      const nextStepNum = Math.min(currentStep + 1, 6);
      setIsStepLoading(true);
      setLoadingDirection("next");
      setTimeout(() => {
        setCurrentStep(nextStepNum);
        router.push(getStepUrl(nextStepNum));
        setTimeout(() => setIsStepLoading(false), 250);
      }, 400);
    } else {
      toast.error("Please fill in all required fields for this step");
    }
  };

  const handlePrevStep = () => {
    if (isStepLoading) return;
    if (currentStep === 1) {
      router.push(home);
    } else {
      const prevStepNum = Math.max(currentStep - 1, 1);
      setIsStepLoading(true);
      setLoadingDirection("prev");
      setTimeout(() => {
        setCurrentStep(prevStepNum);
        router.push(getStepUrl(prevStepNum));
        setTimeout(() => setIsStepLoading(false), 250);
      }, 400);
    }
  };

  const navigateToStep = (targetStep: number) => {
    if (isStepLoading) return;
    if (targetStep <= currentStep && targetStep !== currentStep) {
      setIsStepLoading(true);
      setLoadingDirection(targetStep > currentStep ? "next" : "prev");
      setTimeout(() => {
        setCurrentStep(targetStep);
        router.push(getStepUrl(targetStep));
        setTimeout(() => setIsStepLoading(false), 250);
      }, 400);
    }
  };

  const handleSubmitBusiness = async () => {
    const invalidStep = [1, 2, 3, 4].find((step) => Object.keys(getStepErrors(step)).length > 0);
    if (invalidStep) {
      validateStep(invalidStep);
      setCurrentStep(invalidStep);
      router.push(getStepUrl(invalidStep));
      toast.error("Please complete the highlighted fields");
      return;
    }

    const selectedCategory = (categoriesRes?.data || []).find((c: any) => c._id === formData.categories[0]);
    const optional = {
      logo: formData.logo,
      website: formData.website.trim(),
    };
    const socialLinks = Object.fromEntries(
      (["instagram", "facebook", "tiktok"] as const)
        .map((key) => [key, formData[key].trim()])
        .filter(([, value]) => value),
    );

    const payload = {
      name: formData.name.trim(),
      // Business type is the salon's main category, or the requested one while it is under review.
      businessType: selectedCategory?.name || awaitingReview[0]?.name || formData.name.trim(),
      ownerProvidesServices: formData.ownerProvidesServices,
      description: formData.description.trim(),
      photos: formData.photos,
      email: formData.email.trim(),
      phone: formData.phone.trim(),
      availability: formData.availability,
      address: {
        line1: formData.line1.trim(),
        line2: formData.line2.trim(),
        city: formData.city.trim(),
        state: formData.state.trim(),
        postalCode: formData.postalCode.trim(),
        country: formData.country.trim(),
      },
      location: {
        type: "Point",
        coordinates: [formData.longitude, formData.latitude],
      },
      ...Object.fromEntries(Object.entries(optional).filter(([, value]) => value)),
      ...(Object.keys(socialLinks).length > 0 ? { socialLinks } : {}),
      ...(formData.categories.length > 0
        ? { categories: formData.categories, subCategories: formData.subCategories }
        : {}),
    };

    try {
      await createSalon(payload).unwrap();
      localStorage.removeItem(draftKey());
      // The account now owns a salon, so it belongs to the business area from here on.
      const owner = { ...user, isSalonOwner: true, accountType: "salon_owner" };
      // setUser also refreshes the stored user and role cookie.
      dispatch(setUser(owner));
      toast.success("Your salon is created");
      router.replace("/onboarding");
    } catch (err: any) {
      toast.error(getErrorMessage(err, "Failed to create your salon. Please check your information."));
    }
  };

  if (!user || isProfileLoading || isStatusLoading || hasSalon || !canCreateSalon) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-center p-6">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
          <p className="text-sm font-medium text-foreground">
            {hasSalon
              ? "Your salon is already set up. Taking you to the next steps..."
              : "Checking your account..."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col lg:flex-row w-full overflow-hidden">
      {/* LEFT SIDE: Content & Multi-step Form Wizard (50% Width) */}
      <div className="w-full lg:w-1/2 flex flex-col justify-between p-6 sm:p-10 lg:p-12 xl:p-16 min-h-screen overflow-y-auto">

        {/* Main Content Area */}
        <main className="my-auto py-8 w-full">
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <button
                  type="button"
                  onClick={() => router.push(home)}
                  className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors mb-1 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
                </button>
                <h2 className="font-extrabold text-2xl sm:text-3xl text-foreground tracking-tight">
                  Salon Business Setup
                </h2>
              </div>
            </div>

            {/* Modern 6-Step Timeline Header */}
            <OnboardingHeaderTimeline
              currentStep={currentStep}
              onNavigateToStep={navigateToStep}
            />

              {/* STEP FORM CONTENT WRAPPER WITH OVERLAY LOADING */}
              <div className="relative min-h-[360px] rounded-2xl transition-all duration-300">
                {/* Section Loading Overlay */}
                {isStepLoading && (
                  <div className="absolute inset-0 z-30 rounded-2xl bg-background/85 backdrop-blur-md flex flex-col items-center justify-center p-6 border border-primary/20 shadow-2xl animate-in fade-in duration-200">
                    {/* Glowing Accent Top Bar */}
                    <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary to-transparent animate-pulse rounded-t-2xl" />

                    {/* Loader Ring */}
                    <div className="relative flex items-center justify-center mb-4">
                      <div className="w-14 h-14 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
                      <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center absolute">
                        <Sparkles className="w-4 h-4 text-primary animate-pulse" />
                      </div>
                    </div>

                    {/* Text */}
                    <div className="text-center space-y-1">
                      <p className="text-sm font-semibold text-foreground tracking-wide flex items-center justify-center gap-2">
                        {loadingDirection === "next"
                          ? "Loading Next Step..."
                          : loadingDirection === "prev"
                          ? "Loading Previous Step..."
                          : "Switching Section..."}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        Please wait a moment while we update your view
                      </p>
                    </div>
                  </div>
                )}

                {/* STEP 1: SALON INFO */}
                {currentStep === 1 && (
                  <StepSalonInfo formData={formData} setFormData={setFormData} errors={errors} />
                )}

                {/* STEP 2: BUSINESS CATEGORY */}
                {currentStep === 2 && (
                  <StepCategory formData={formData} setFormData={setFormData} errors={errors} />
                )}

                {/* STEP 3: CONTACT & LINKS */}
                {currentStep === 3 && (
                  <StepContact formData={formData} setFormData={setFormData} errors={errors} />
                )}

                {/* STEP 4: ADDRESS */}
                {currentStep === 4 && (
                  <StepAddress
                    formData={formData}
                    setFormData={setFormData}
                    errors={errors}
                    onLocationSelect={handleLocationSelect}
                  />
                )}

                {/* STEP 5: SCHEDULE */}
                {currentStep === 5 && (
                  <StepSchedule
                    formData={formData}
                    handleAvailabilityToggle={handleAvailabilityToggle}
                    handleAvailabilityTimeChange={handleAvailabilityTimeChange}
                  />
                )}

                {/* STEP 6: MEDIA */}
                {currentStep === 6 && (
                  <StepMedia
                    formData={formData}
                    handleMultiplePhotosUpload={handleMultiplePhotosUpload}
                    handleRemovePhoto={handleRemovePhoto}
                    isUploading={isUploading}
                  />
                )}
              </div>

              {/* Navigation Buttons Footer */}
              <div className="flex items-center justify-between pt-6 border-t border-border mt-6">
                <button
                  type="button"
                  onClick={handlePrevStep}
                  disabled={isStepLoading}
                  className="px-5 py-2.5 rounded-xl border border-border bg-card hover:bg-accent text-foreground text-xs font-semibold transition-colors flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isStepLoading && loadingDirection === "prev" && (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                  )}
                  Previous
                </button>

                {currentStep < 6 ? (
                  <button
                    type="button"
                    onClick={handleNextStep}
                    disabled={isStepLoading}
                    className="px-6 py-2.5 rounded-xl bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isStepLoading && loadingDirection === "next" ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Loading...</span>
                      </>
                    ) : (
                      <>
                        <span>Next Step</span>
                        <ArrowRight className="w-4 h-4" />
                      </>
                    )}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmitBusiness}
                    disabled={isSubmitting || isStepLoading}
                    className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors flex items-center gap-2 cursor-pointer shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Creating Salon...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        <span>Complete Setup</span>
                      </>
                    )}
                  </button>
                )}
              </div>
            </div>
        </main>
      </div>

      {/* RIGHT SIDE: Visual Split Screen Graphic (50% Width) */}
      <OnboardingSidebarGraphic />
    </div>
  );
}
