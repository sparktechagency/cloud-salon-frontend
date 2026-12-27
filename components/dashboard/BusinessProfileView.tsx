"use client";

import { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";
import CustomSelect from "@/components/ui/CustomSelect";

import {
  Building2,
  MapPin,
  Clock,
  ImageIcon,
  Edit3,
  Globe,
  Instagram,
  Phone,
  Mail,
  Star,
  Upload,
  Trash2,
  Loader2,
  Eye,
  CalendarCheck,
  DollarSign,
  Save,
  ExternalLink,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
  BadgeCheck,
  User,
  Navigation,
  ChevronRight,
  Calendar,
} from "lucide-react";
import { useGetMySalonQuery, useUpdateSalonMutation } from "@/features/salon/salonApi";
import { useUploadMutation } from "@/features/upload/uploadApi";
import { useGetAllCategoryQuery } from "@/features/category/category";
import CategoryPicker, { toIdList } from "@/components/shared/CategoryPicker";
import { PhoneInput } from "@/components/ui/phone-input";
import { getErrorMessage } from "@/utils/getErrorMessage";

const GoogleMapPicker = dynamic(() => import("@/components/shared/GoogleMapPicker"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[300px] sm:h-[360px] rounded-2xl bg-accent/40 animate-pulse border border-border flex items-center justify-center text-xs text-muted-foreground">
      <Loader2 className="w-5 h-5 animate-spin text-primary mr-2" />
      <span>Loading Google Map...</span>
    </div>
  ),
});

const isWebUrl = (value: string) => {
  try {
    return /^https?:$/.test(new URL(value).protocol);
  } catch {
    return false;
  }
};

function ShowcasePhotoItem({
  src,
  alt,
  isCover,
  badgeText,
  onClick,
}: {
  src: string;
  alt: string;
  isCover?: boolean;
  badgeText?: string;
  onClick?: () => void;
}) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  return (
    <div
      onClick={onClick}
      className={`relative w-full h-full rounded-2xl overflow-hidden border border-border group bg-accent shadow-2xs ${
        onClick ? "cursor-pointer" : ""
      }`}
    >
      {hasError ? (
        <div className="absolute inset-0 flex items-center justify-center text-muted-foreground">
          <ImageIcon className="w-6 h-6" />
        </div>
      ) : (
        <Image
          src={src}
          alt={alt}
          fill
          unoptimized
          onError={() => setHasError(true)}
          className="object-cover group-hover:scale-105 transition-transform duration-300"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-3 pointer-events-none">
        <span className="text-white text-[11px] font-medium drop-shadow-sm truncate">
          {alt}
        </span>
      </div>
      {isCover && (
        <div className="absolute top-2.5 left-2.5 z-10 pointer-events-none">
          <span className="bg-background/90 backdrop-blur-md text-foreground text-[10px] font-bold px-2 py-0.5 rounded-md border border-border/60 shadow-xs flex items-center gap-1">
            <Sparkles className="w-3 h-3 text-primary" />
            <span>Cover Photo</span>
          </span>
        </div>
      )}
      {badgeText && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-[2px] flex flex-col items-center justify-center gap-1 text-white font-bold text-xs p-2 text-center group-hover:bg-black/70 transition-colors">
          <ImageIcon className="w-4 h-4 text-primary" />
          <span>{badgeText}</span>
        </div>
      )}
    </div>
  );
}

export default function BusinessProfileView() {
  const [activeTab, setActiveTab] = useState<"overview" | "edit" | "location" | "hours" | "photos">("overview");

  // RTK Query Hooks
  const { data: salonResponse, isLoading: isSalonLoading } = useGetMySalonQuery(undefined);
  const { data: categoryResponse } = useGetAllCategoryQuery({ entityType: "salon", limit: 200 });
  const [updateSalon, { isLoading: isUpdating }] = useUpdateSalonMutation();
  const [uploadMedia, { isLoading: isUploading }] = useUploadMutation();

  const salonData = salonResponse?.data;
  const categoriesList = Array.isArray(categoryResponse?.data)
    ? categoryResponse.data
    : Array.isArray(categoryResponse)
      ? categoryResponse
      : [];

  // Ref & State to synchronize right side image height with left side cards
  const leftColRef = useRef<HTMLDivElement>(null);
  const [leftHeight, setLeftHeight] = useState<number | null>(null);

  useEffect(() => {
    const el = leftColRef.current;
    if (!el) return;

    const updateHeight = () => {
      if (typeof window !== "undefined" && window.innerWidth >= 1024) {
        setLeftHeight(el.offsetHeight);
      } else {
        setLeftHeight(null);
      }
    };

    updateHeight();

    const resizeObserver = new ResizeObserver(() => {
      updateHeight();
    });
    resizeObserver.observe(el);

    window.addEventListener("resize", updateHeight);
    return () => {
      resizeObserver.disconnect();
      window.removeEventListener("resize", updateHeight);
    };
  }, [salonData, activeTab]);

  // Business Form State
  const [formData, setFormData] = useState({
    name: "",
    categories: [] as string[],
    subCategories: [] as string[],
    ownerProvidesServices: true,
    description: "",
    logo: "",
    photos: [] as string[],
    email: "",
    phone: "",
    website: "",
    instagram: "",
    facebook: "",
    tiktok: "",
    bufferMinutes: 0,
    dateOverrides: [] as Array<{
      date: string;
      isClosed: boolean;
      openTime: string;
      closeTime: string;
      reason: string;
    }>,
    breaks: [] as Array<{ day: string; startTime: string; endTime: string }>,
    availability: [
      { day: "Monday", openTime: "09:00", closeTime: "19:00", isAvailable: true },
      { day: "Tuesday", openTime: "09:00", closeTime: "19:00", isAvailable: true },
      { day: "Wednesday", openTime: "09:00", closeTime: "19:00", isAvailable: true },
      { day: "Thursday", openTime: "09:00", closeTime: "19:00", isAvailable: true },
      { day: "Friday", openTime: "09:00", closeTime: "19:00", isAvailable: true },
      { day: "Saturday", openTime: "09:00", closeTime: "19:00", isAvailable: true },
      { day: "Sunday", openTime: "00:00", closeTime: "00:00", isAvailable: false },
    ],
    address: {
      line1: "",
      line2: "",
      city: "",
      state: "",
      postalCode: "",
      country: "",
    },
    location: {
      type: "Point",
      coordinates: [0, 0], // 0,0 means "not set yet"
    },
  });

  // Populate form data when salonData is fetched
  useEffect(() => {
    if (salonData) {
      setFormData({
        name: salonData.name || "",
        categories: toIdList(salonData.categories, salonData.category),
        subCategories: toIdList(salonData.subCategories, salonData.subCategory),
        ownerProvidesServices: salonData.ownerProvidesServices !== false,
        description: salonData.description || "",
        logo: salonData.logo || "",
        photos: Array.isArray(salonData.photos) ? salonData.photos : [],
        email: salonData.email || "",
        phone: salonData.phone || "",
        website: salonData.website || "",
        instagram: salonData.socialLinks?.instagram || salonData.instagram || "",
        facebook: salonData.socialLinks?.facebook || "",
        tiktok: salonData.socialLinks?.tiktok || "",
        bufferMinutes: Number(salonData.bufferMinutes) || 0,
        dateOverrides: Array.isArray(salonData.dateOverrides) ? salonData.dateOverrides : [],
        breaks: Array.isArray(salonData.breaks) ? salonData.breaks : [],
        availability: Array.isArray(salonData.availability) && salonData.availability.length > 0
          ? salonData.availability
          : [
            { day: "Monday", openTime: "09:00", closeTime: "19:00", isAvailable: true },
            { day: "Tuesday", openTime: "09:00", closeTime: "19:00", isAvailable: true },
            { day: "Wednesday", openTime: "09:00", closeTime: "19:00", isAvailable: true },
            { day: "Thursday", openTime: "09:00", closeTime: "19:00", isAvailable: true },
            { day: "Friday", openTime: "09:00", closeTime: "19:00", isAvailable: true },
            { day: "Saturday", openTime: "09:00", closeTime: "19:00", isAvailable: true },
            { day: "Sunday", openTime: "00:00", closeTime: "00:00", isAvailable: false },
          ],
        address: {
          line1: salonData.address?.line1 || "",
          line2: salonData.address?.line2 || "",
          city: salonData.address?.city || "",
          state: salonData.address?.state || "",
          postalCode: salonData.address?.postalCode || "",
          country: salonData.address?.country || "",
        },
        location: {
          type: "Point",
          coordinates: Array.isArray(salonData.location?.coordinates)
            ? [salonData.location.coordinates[0], salonData.location.coordinates[1]]
            : [0, 0],
        },
      });
    }
  }, [salonData]);

  const activeCategoryName =
    categoriesList.find((c: any) => c._id === formData.categories[0])?.name || salonData?.businessType || "";

  // Single Logo Upload
  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const uploadFormData = new FormData();
    uploadFormData.append("image", file);
    try {
      const res = await uploadMedia(uploadFormData).unwrap();
      const url = res?.data?.images?.[0];
      if (url) {
        setFormData((prev) => ({ ...prev, logo: url }));
        toast.success("Logo uploaded successfully!");
      }
    } catch (err) {
      console.error("Logo upload error:", err);
      toast.error("Failed to upload logo.");
    }
  };

  // Multiple Photos Gallery Upload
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
        console.error("Failed to upload photo file:", file.name, err);
      }
    }

    if (newUploadedUrls.length > 0) {
      setFormData((prev) => ({
        ...prev,
        photos: [...prev.photos, ...newUploadedUrls],
        logo: prev.logo || newUploadedUrls[0],
      }));
      toast.success(`${newUploadedUrls.length} image(s) uploaded successfully!`);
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
      location: {
        type: "Point",
        coordinates: [Number(data.lng.toFixed(6)), Number(data.lat.toFixed(6))],
      },
      address: {
        ...prev.address,
        line1: data.line1 || prev.address.line1,
        city: data.city || prev.address.city,
        state: data.state || prev.address.state,
        postalCode: data.postalCode || prev.address.postalCode,
        country: data.country || prev.address.country,
      },
    }));
  };

  // Submit Update Salon Payload
  const handleSaveSalon = async (sectionName: string) => {
    if (!salonData?._id) {
      toast.error("Salon ID not found. Please reload page.");
      return;
    }

    const address = {
      line1: formData.address.line1.trim(),
      line2: formData.address.line2.trim(),
      city: formData.address.city.trim(),
      state: formData.address.state.trim(),
      postalCode: formData.address.postalCode.trim(),
      country: formData.address.country.trim(),
    };
    const isAddressComplete =
      Boolean(address.line1 && address.city && address.state && address.postalCode && address.country) &&
      formData.location.coordinates.some((value) => value !== 0);
    const website = formData.website.trim();

    const problem =
      sectionName === "Location Details" && !isAddressComplete
        ? "Select your address on the map and fill in city, state, postal code and country"
        : !formData.name.trim()
          ? "Salon name is required"
          : !formData.email.trim()
            ? "Contact email is required"
            : !formData.phone.trim()
              ? "Phone number is required"
              : website && !isWebUrl(website)
                ? "Enter the full website link starting with https://"
                : "";
    if (problem) {
      toast.error(problem);
      return;
    }

    try {
      const payload = {
        name: formData.name.trim(),
        ...(activeCategoryName ? { businessType: activeCategoryName } : {}),
        categories: formData.categories,
        subCategories: formData.subCategories,
        ownerProvidesServices: formData.ownerProvidesServices,
        description: formData.description.trim(),
        logo: formData.logo,
        photos: formData.photos,
        email: formData.email.trim(),
        phone: formData.phone.trim(),
        website,
        socialLinks: {
          instagram: formData.instagram.trim(),
          facebook: formData.facebook.trim(),
          tiktok: formData.tiktok.trim(),
        },
        bufferMinutes: Math.max(0, Number(formData.bufferMinutes) || 0),
        dateOverrides: formData.dateOverrides,
        breaks: formData.breaks,
        availability: formData.availability,
        ...(isAddressComplete ? { address, location: formData.location } : {}),
      };

      const res = await updateSalon({ salonId: salonData._id, data: payload }).unwrap();
      toast.success(res?.message || `${sectionName} updated successfully!`);
    } catch (err: any) {
      toast.error(getErrorMessage(err, `Failed to update ${sectionName}.`));
    }
  };

  if (isSalonLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[55vh] py-16 space-y-4 animate-in fade-in duration-300">
        <div className="relative flex items-center justify-center">
          <div className="absolute w-16 h-16 rounded-full bg-primary/20 blur-xl animate-pulse" />
          <div className="w-12 h-12 rounded-full border-2 border-primary/20 border-t-primary animate-spin" />
          <div className="absolute flex items-center justify-center text-primary">
            <Building2 className="w-5 h-5 animate-pulse" />
          </div>
        </div>
        <div className="space-y-1 text-center">
          <p className="text-xs font-semibold tracking-widest uppercase text-foreground/80 font-sans">
            Salon Profile
          </p>
          <p className="text-[11px] text-muted-foreground">
            Fetching salon profile details...
          </p>
        </div>
      </div>
    );
  }

  if (!salonData?._id) {
    return (
      <div className="bg-card border border-border rounded-2xl p-10 text-center space-y-3">
        <Building2 className="w-10 h-10 text-muted-foreground mx-auto" />
        <h1 className="font-bold text-lg text-foreground">Your salon is not set up yet</h1>
        <p className="text-xs text-muted-foreground">Add your salon details to manage its profile here.</p>
        <Link
          href="/onboarding/business/saloninfo"
          className="inline-flex px-5 py-2.5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold"
        >
          Set up my salon
        </Link>
      </div>
    );
  }

  const daysOfWeek = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const currentDayName = daysOfWeek[new Date().getDay()];
  const availableDaysCount = formData.availability.filter((d) => d.isAvailable).length;

  return (
    <div className="space-y-8 pb-16 font-sans text-foreground">
      {/* Top Title Header & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-bold border border-primary/20">
            <Building2 className="w-3.5 h-3.5" />
            <span>Salon Business Management</span>
          </div>
          <h1 className="font-extrabold text-3xl sm:text-4xl text-foreground pt-1 tracking-tight">
            Business Profile
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Manage your salon information, location map, business hours, and photo gallery.
          </p>
        </div>
      </div>

      {/* 5 Navigation Tabs Header with Underline Active Style */}
      <div className="flex items-center gap-6 sm:gap-8 border-b border-border overflow-x-auto scrollbar-none">
        {[
          { key: "overview", label: "Overview", icon: Eye },
          { key: "edit", label: "Edit Profile", icon: Edit3 },
          { key: "location", label: "Location", icon: MapPin },
          { key: "hours", label: "Business Hours", icon: Clock },
          { key: "photos", label: "Photos", icon: ImageIcon },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key as any)}
              className={`group relative pb-3.5 pt-2 px-1 text-xs sm:text-sm font-medium transition-all flex items-center gap-2 shrink-0 cursor-pointer ${isActive
                ? "text-primary font-semibold"
                : "text-muted-foreground hover:text-foreground"
                }`}
            >
              <Icon
                className={`w-4 h-4 transition-colors ${isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground"
                  }`}
              />
              <span>{tab.label}</span>
              {isActive && (
                <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary rounded-full shadow-sm" />
              )}
            </button>
          );
        })}
      </div>

      {/* TAB 1: OVERVIEW */}
      {activeTab === "overview" && (
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Main Salon Banner & Profile Identity Card */}
          <div className="relative bg-card border border-border rounded-3xl overflow-hidden shadow-md">
            {/* Banner Image */}
            <div className="relative h-56 sm:h-72 w-full bg-accent/40">
              {formData.photos[0] && (
                <Image
                  src={formData.photos[0]}
                  alt={formData.name}
                  fill
                  priority
                  unoptimized
                  className="object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-black/30" />
            </div>

            {/* Overlapping Profile Info Strip */}
            <div className="relative p-6 sm:p-8 -mt-16 sm:-mt-20 flex flex-col md:flex-row md:items-end justify-between gap-6 z-10">
              <div className="flex flex-col sm:flex-row items-start sm:items-end gap-5">
                {/* Salon Logo with verified badge */}
                <div className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-card border-4 border-background shadow-2xl overflow-hidden shrink-0 ring-1 ring-border/50">
                  {formData.logo ? (
                    <Image
                      src={formData.logo}
                      alt={formData.name || "Salon Logo"}
                      fill
                      unoptimized
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-primary/20 text-primary flex items-center justify-center font-bold text-3xl">
                      {formData.name?.charAt(0) || "S"}
                    </div>
                  )}
                </div>

                {/* Salon Name, Rating, Category, Description */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="text-2xl sm:text-3xl font-bold text-foreground">
                      {formData.name || "Salon Business"}
                    </h2>
                    {activeCategoryName && (
                      <span className="bg-primary/15 text-primary text-xs font-bold px-3 py-1 rounded-full border border-primary/20">
                        {activeCategoryName}
                      </span>
                    )}
                  </div>

                  {/* Integrated Rating Strip (Directly in Profile Header) */}
                  <div className="flex items-center gap-3 text-xs flex-wrap">
                    <div className="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/20 px-2.5 py-1 rounded-lg">
                      <div className="flex items-center text-amber-500">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-3.5 h-3.5 ${star <= Math.round(salonData?.avgRating || 0)
                              ? "fill-amber-500 text-amber-500"
                              : "text-amber-500/30"
                              }`}
                          />
                        ))}
                      </div>
                      <span className="font-bold text-amber-600 dark:text-amber-400">
                        {(salonData?.avgRating || 0).toFixed(1)}
                      </span>
                    </div>

                    <span className="text-muted-foreground font-medium">
                      {salonData?.totalReviews && salonData.totalReviews > 0
                        ? `${salonData.totalReviews} verified reviews`
                        : "0 reviews · New studio"}
                    </span>

                    <span className="text-muted-foreground/40">•</span>

                    <span className="text-muted-foreground flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-primary" />
                      <span>
                        {[formData.address.city, formData.address.country].filter(Boolean).join(", ") || "Location not set"}
                      </span>
                    </span>

                    {salonData?.createdAt && (
                      <>
                        <span className="text-muted-foreground/40">•</span>
                        <span className="text-muted-foreground flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-primary" />
                          <span>
                            Member since{" "}
                            {new Date(salonData.createdAt).toLocaleDateString("en-US", {
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                        </span>
                      </>
                    )}
                  </div>

                  <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed max-w-2xl pt-0.5">
                    {formData.description || "No description provided yet."}
                  </p>
                </div>
              </div>

              {/* Header Action Buttons */}
              <div className="flex items-center gap-2.5 shrink-0 self-start sm:self-end">
                <button
                  type="button"
                  onClick={() => setActiveTab("edit")}
                  className="bg-card hover:bg-accent text-foreground border border-border text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-2xs"
                >
                  <Edit3 className="w-3.5 h-3.5 text-primary" />
                  <span>Edit Profile</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("photos")}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-semibold px-4 py-2.5 rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shadow-sm"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Manage Photos ({formData.photos.length})</span>
                </button>
              </div>
            </div>
          </div>

          {/* Two-Column Content Grid: Left Contact & Info (5 cols) / Right Gallery & Hours (7 cols) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* Left 5 Cols: Business Info & Contacts */}
            <div ref={leftColRef} className="lg:col-span-5 flex flex-col gap-6">
              <div className="bg-card border border-border rounded-2xl p-6 space-y-5 shadow-2xs">
                <div className="flex items-center justify-between border-b border-border pb-3.5">
                  <h3 className="font-bold text-base text-foreground flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-primary" />
                    <span>Business Information</span>
                  </h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab("edit")}
                    className="text-xs font-semibold text-primary hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <Edit3 className="w-3 h-3" />
                    <span>Edit</span>
                  </button>
                </div>

                {/* Contact Items */}
                <div className="space-y-4 text-xs">
                  {/* Phone */}
                  <div className="flex items-start gap-3 text-muted-foreground">
                    <div className="w-8 h-8 rounded-xl bg-accent flex items-center justify-center shrink-0 text-primary">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block font-semibold text-foreground">Phone Number</span>
                      {formData.phone ? (
                        <a
                          href={`tel:${formData.phone}`}
                          className="text-foreground hover:text-primary transition-colors hover:underline font-medium break-all"
                        >
                          {formData.phone}
                        </a>
                      ) : (
                        <span className="text-muted-foreground/60 italic">Not provided</span>
                      )}
                    </div>
                  </div>

                  {/* Email */}
                  <div className="flex items-start gap-3 text-muted-foreground">
                    <div className="w-8 h-8 rounded-xl bg-accent flex items-center justify-center shrink-0 text-primary">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block font-semibold text-foreground">Email Address</span>
                      {formData.email ? (
                        <a
                          href={`mailto:${formData.email}`}
                          className="text-foreground hover:text-primary transition-colors hover:underline font-medium break-all"
                        >
                          {formData.email}
                        </a>
                      ) : (
                        <span className="text-muted-foreground/60 italic">Not provided</span>
                      )}
                    </div>
                  </div>

                  {/* Website */}
                  <div className="flex items-start gap-3 text-muted-foreground">
                    <div className="w-8 h-8 rounded-xl bg-accent flex items-center justify-center shrink-0 text-primary">
                      <Globe className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block font-semibold text-foreground">Website</span>
                      {formData.website ? (
                        <a
                          href={formData.website.startsWith("http") ? formData.website : `https://${formData.website}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline font-medium inline-flex items-center gap-1 break-all"
                        >
                          <span>{formData.website.replace(/^https?:\/\//, "")}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      ) : (
                        <span className="text-muted-foreground/60 italic">Not provided</span>
                      )}
                    </div>
                  </div>

                  {/* Instagram */}
                  <div className="flex items-start gap-3 text-muted-foreground">
                    <div className="w-8 h-8 rounded-xl bg-accent flex items-center justify-center shrink-0 text-primary">
                      <Instagram className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="block font-semibold text-foreground">Instagram</span>
                      {formData.instagram ? (
                        <a
                          href={
                            formData.instagram.startsWith("http")
                              ? formData.instagram
                              : `https://instagram.com/${formData.instagram.replace(/^@/, "")}`
                          }
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-foreground hover:text-primary transition-colors hover:underline font-medium"
                        >
                          {formData.instagram.startsWith("@") ? formData.instagram : `@${formData.instagram}`}
                        </a>
                      ) : (
                        <span className="text-muted-foreground/60 italic">Not provided</span>
                      )}
                    </div>
                  </div>

                  {/* Address & GPS Map */}
                  <div className="flex items-start gap-3 text-muted-foreground pt-3 border-t border-border">
                    <div className="w-8 h-8 rounded-xl bg-accent flex items-center justify-center shrink-0 text-primary">
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="block font-semibold text-foreground">Salon Location</span>
                        <button
                          type="button"
                          onClick={() => setActiveTab("location")}
                          className="text-[11px] text-primary hover:underline font-semibold cursor-pointer"
                        >
                          Edit Map
                        </button>
                      </div>
                      <p className="text-foreground font-medium">
                        {formData.address.line1 || "Street address not configured"}
                        {formData.address.line2 ? `, ${formData.address.line2}` : ""}
                      </p>
                      <p className="text-muted-foreground">
                        {[
                          formData.address.city,
                          formData.address.state,
                          formData.address.postalCode,
                          formData.address.country,
                        ]
                          .filter(Boolean)
                          .join(", ")}
                      </p>

                      {/* Coordinates & Google Maps CTA */}
                      <div className="pt-2 flex items-center gap-2 flex-wrap">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-accent text-[11px] font-mono text-muted-foreground">
                          <Navigation className="w-3 h-3 text-primary" />
                          <span>
                            {Number(formData.location.coordinates[1]).toFixed(4)}° N,{" "}
                            {Number(formData.location.coordinates[0]).toFixed(4)}° E
                          </span>
                        </span>
                        <a
                          href={`https://www.google.com/maps?q=${formData.location.coordinates[1]},${formData.location.coordinates[0]}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline"
                        >
                          <span>Google Maps</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Business Creator / Owner Card (from createdBy) */}
              {salonData?.createdBy && (
                <div className="bg-card border border-border rounded-2xl p-5 space-y-3 shadow-2xs">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-primary/10 border border-primary/20 text-primary flex items-center justify-center font-bold text-lg shrink-0">
                      {salonData.createdBy.firstName?.[0] || <User className="w-5 h-5" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-semibold text-xs sm:text-sm text-foreground truncate">
                          {salonData.createdBy.firstName} {salonData.createdBy.lastName}
                        </h4>
                        {salonData.createdBy.isSalonOwner && (
                          <span className="bg-primary/15 text-primary text-[10px] font-bold px-2 py-0.5 rounded-full border border-primary/20">
                            Salon Owner
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {salonData.createdBy.email || "Registered Professional"}
                      </p>
                    </div>
                  </div>
                  {salonData.createdBy.phone?.number && (
                    <div className="text-[11px] text-muted-foreground flex items-center gap-2 pt-2 border-t border-border">
                      <Phone className="w-3.5 h-3.5 text-primary" />
                      <span>Direct: {salonData.createdBy.phone.number}</span>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Right 7 Cols: Photo Gallery Showcase */}
            <div className="lg:col-span-7 flex flex-col">
              {/* Photo Gallery Showcase Card */}
              <div
                style={{ height: leftHeight ? `${leftHeight}px` : undefined }}
                className="bg-card border border-border rounded-2xl p-6 flex flex-col shadow-2xs h-full"
              >
                <div className="flex items-center justify-between border-b border-border pb-3.5 shrink-0">
                  <div className="flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-primary" />
                    <h3 className="font-bold text-base text-foreground">
                      Photo Gallery Showcase
                    </h3>
                    <span className="text-xs bg-primary/10 text-primary font-bold px-2.5 py-0.5 rounded-full">
                      {formData.photos.length} Photos
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveTab("photos")}
                    className="text-xs font-semibold text-primary hover:underline cursor-pointer flex items-center gap-1"
                  >
                    <span>Manage Gallery</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Dynamic Gallery Showcase matching left column height */}
                <div className="flex-1 min-h-[300px] sm:min-h-[360px] lg:min-h-0 pt-4">
                  {/* 0 Photos: Empty State */}
                  {formData.photos.length === 0 && (
                    <div className="w-full h-full border border-dashed border-border rounded-2xl p-8 flex flex-col items-center justify-center text-center space-y-3 bg-accent/10">
                      <div className="w-12 h-12 rounded-full bg-primary/10 text-primary mx-auto flex items-center justify-center">
                        <ImageIcon className="w-6 h-6" />
                      </div>
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-foreground">No gallery photos yet</p>
                        <p className="text-[11px] text-muted-foreground max-w-xs">
                          Upload high quality pictures of your studio interior, services, and work.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setActiveTab("photos")}
                        className="bg-primary text-primary-foreground text-xs font-semibold px-4 py-2 rounded-xl inline-flex items-center gap-2 cursor-pointer shadow-sm hover:bg-primary/90 transition-all"
                      >
                        <Upload className="w-3.5 h-3.5" />
                        <span>Upload Salon Photos</span>
                      </button>
                    </div>
                  )}

                  {/* 1 Photo */}
                  {formData.photos.length === 1 && (
                    <div className="w-full h-full">
                      <ShowcasePhotoItem
                        src={formData.photos[0]}
                        alt="Featured Cover Photo"
                        isCover
                        onClick={() => setActiveTab("photos")}
                      />
                    </div>
                  )}

                  {/* 2 Photos */}
                  {formData.photos.length === 2 && (
                    <div className="grid grid-cols-2 gap-3 h-full">
                      <ShowcasePhotoItem
                        src={formData.photos[0]}
                        alt="Featured Cover Photo"
                        isCover
                        onClick={() => setActiveTab("photos")}
                      />
                      <ShowcasePhotoItem
                        src={formData.photos[1]}
                        alt="Salon Photo 2"
                        onClick={() => setActiveTab("photos")}
                      />
                    </div>
                  )}

                  {/* 3 Photos (User scenario) */}
                  {formData.photos.length === 3 && (
                    <div className="grid grid-cols-12 gap-3 h-full">
                      <div className="col-span-7 sm:col-span-8 h-full">
                        <ShowcasePhotoItem
                          src={formData.photos[0]}
                          alt="Featured Cover Photo"
                          isCover
                          onClick={() => setActiveTab("photos")}
                        />
                      </div>
                      <div className="col-span-5 sm:col-span-4 flex flex-col gap-3 h-full">
                        <div className="flex-1 min-h-0">
                          <ShowcasePhotoItem
                            src={formData.photos[1]}
                            alt="Salon Photo 2"
                            onClick={() => setActiveTab("photos")}
                          />
                        </div>
                        <div className="flex-1 min-h-0">
                          <ShowcasePhotoItem
                            src={formData.photos[2]}
                            alt="Salon Photo 3"
                            onClick={() => setActiveTab("photos")}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* 4 Photos */}
                  {formData.photos.length === 4 && (
                    <div className="grid grid-cols-12 gap-3 h-full">
                      <div className="col-span-7 sm:col-span-8 h-full">
                        <ShowcasePhotoItem
                          src={formData.photos[0]}
                          alt="Featured Cover Photo"
                          isCover
                          onClick={() => setActiveTab("photos")}
                        />
                      </div>
                      <div className="col-span-5 sm:col-span-4 flex flex-col gap-2.5 h-full">
                        {formData.photos.slice(1, 4).map((url, i) => (
                          <div key={i} className="flex-1 min-h-0">
                            <ShowcasePhotoItem
                              src={url}
                              alt={`Salon Photo ${i + 2}`}
                              onClick={() => setActiveTab("photos")}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* 5 or more Photos */}
                  {formData.photos.length >= 5 && (
                    <div className="grid grid-cols-12 gap-3 h-full">
                      <div className="col-span-7 sm:col-span-7 h-full">
                        <ShowcasePhotoItem
                          src={formData.photos[0]}
                          alt="Featured Cover Photo"
                          isCover
                          onClick={() => setActiveTab("photos")}
                        />
                      </div>
                      <div className="col-span-5 sm:col-span-5 grid grid-cols-2 grid-rows-2 gap-2.5 h-full">
                        {formData.photos.slice(1, 5).map((url, i) => {
                          const isLastSlot = i === 3 && formData.photos.length > 5;
                          const remainingCount = formData.photos.length - 5;
                          return (
                            <div key={i} className="h-full min-h-0">
                              <ShowcasePhotoItem
                                src={url}
                                alt={`Salon Photo ${i + 2}`}
                                badgeText={isLastSlot ? `+${remainingCount} More` : undefined}
                                onClick={() => setActiveTab("photos")}
                              />
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: EDIT PROFILE */}
      {activeTab === "edit" && (
        <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 space-y-6 animate-in fade-in duration-200 shadow-xs max-w-3xl">
          <div className="border-b border-border pb-4">
            <h2 className="font-bold text-xl text-foreground">Edit Salon Profile</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Update your business name, logo image, category, contact information, and biography.
            </p>
          </div>

          {/* Logo Upload Box */}
          <div className="space-y-2">
            <label className="text-xs font-semibold text-foreground block">Salon Logo Image</label>
            <div className="flex items-center gap-4">
              <div className="relative w-20 h-20 rounded-2xl border border-border overflow-hidden bg-accent shrink-0">
                {formData.logo ? (
                  <Image src={formData.logo} alt="Salon Logo" fill unoptimized className="object-cover" />
                ) : (
                  <div className="w-full h-full bg-primary/20 text-primary flex items-center justify-center font-bold text-2xl">
                    {formData.name?.charAt(0) || "S"}
                  </div>
                )}
              </div>

              <label className="bg-primary/10 hover:bg-primary/20 text-primary border border-primary/20 text-xs font-semibold px-4 py-2.5 rounded-xl cursor-pointer transition-colors inline-flex items-center gap-2 shadow-2xs">
                {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                <span>Upload Logo</span>
                <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              </label>
            </div>
          </div>

          {/* Form Fields */}
          <div className="space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground block">Salon Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Your salon name"
                className="w-full bg-accent/50 border border-border rounded-xl px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            <div className="space-y-1.5">
              <CategoryPicker
                entityType="salon"
                label="Business categories"
                value={formData.categories}
                onChange={(categories) => setFormData((prev) => ({ ...prev, categories }))}
                subValue={formData.subCategories}
                onSubChange={(subCategories) => setFormData((prev) => ({ ...prev, subCategories }))}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground block">
                Salon Owner Mode
              </label>
              <CustomSelect
                value={formData.ownerProvidesServices ? "owner_pro" : "management_only"}
                onChange={(val) =>
                  setFormData({
                    ...formData,
                    ownerProvidesServices: val !== "management_only",
                  })
                }
                options={[
                  {
                    value: "owner_pro",
                    label: "Salon Owner & Professional (manage + provide services)",
                  },
                  {
                    value: "management_only",
                    label: "Management Only (staff provide services)",
                  },
                ]}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-foreground block">Salon Description</label>
              <textarea
                rows={4}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Full-service boutique salon specializing in modern hair styling and beauty care..."
                className="w-full bg-accent/50 border border-border rounded-xl p-3.5 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary leading-relaxed"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">Contact Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="you@yoursalon.com"
                  className="w-full bg-accent/50 border border-border rounded-xl px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">Phone Number</label>
                <PhoneInput
                  value={formData.phone}
                  onChange={(val) => setFormData({ ...formData, phone: val || "" })}
                  placeholder="Phone number"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">Website URL</label>
                <input
                  type="url"
                  value={formData.website}
                  onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  placeholder="https://"
                  className="w-full bg-accent/50 border border-border rounded-xl px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-foreground block">Instagram Handle</label>
                <input
                  type="text"
                  value={formData.instagram}
                  onChange={(e) => setFormData({ ...formData, instagram: e.target.value })}
                  placeholder="@handle or profile link"
                  className="w-full bg-accent/50 border border-border rounded-xl px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
              {(["facebook", "tiktok"] as const).map((key) => (
                <div key={key} className="space-y-1.5">
                  <label htmlFor={`salon-${key}`} className="text-xs font-semibold text-foreground block">
                    {key === "facebook" ? "Facebook" : "TikTok"}
                  </label>
                  <input
                    id={`salon-${key}`}
                    type="text"
                    value={formData[key]}
                    onChange={(e) => setFormData({ ...formData, [key]: e.target.value })}
                    placeholder="@handle or profile link"
                    className="w-full bg-accent/50 border border-border rounded-xl px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label className="text-xs font-semibold text-foreground">
              Buffer Time Between Appointments (minutes)
            </label>
            <input
              type="number"
              min={0}
              max={120}
              value={formData.bufferMinutes}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  bufferMinutes: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-28 rounded-lg border border-input bg-background px-3 py-1.5 text-sm"
            />
          </div>

          {/* Specific-Date Opening Hour Overrides */}
          <div className="pt-4 border-t border-border space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Specific-Date Overrides &amp; Holidays
                </h3>
                <p className="text-xs text-muted-foreground">
                  Override opening hours or close the salon for specific dates.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setFormData((prev) => ({
                    ...prev,
                    dateOverrides: [
                      ...prev.dateOverrides,
                      {
                        date: new Date().toISOString().slice(0, 10),
                        isClosed: false,
                        openTime: "10:00",
                        closeTime: "16:00",
                        reason: "",
                      },
                    ],
                  }))
                }
                className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-border hover:bg-accent"
              >
                + Add Date Override
              </button>
            </div>
            {formData.dateOverrides.map((ov, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-6 gap-2 items-center p-3 rounded-xl border border-border bg-accent/20"
              >
                <input
                  type="date"
                  value={ov.date}
                  onChange={(e) => {
                    const next = [...formData.dateOverrides];
                    next[idx] = { ...next[idx], date: e.target.value };
                    setFormData({ ...formData, dateOverrides: next });
                  }}
                  className="bg-background border border-border rounded-lg px-2 py-1.5 text-xs"
                />
                <label className="flex items-center gap-1.5 text-xs">
                  <input
                    type="checkbox"
                    checked={ov.isClosed}
                    onChange={(e) => {
                      const next = [...formData.dateOverrides];
                      next[idx] = { ...next[idx], isClosed: e.target.checked };
                      setFormData({ ...formData, dateOverrides: next });
                    }}
                  />
                  Closed
                </label>
                {!ov.isClosed ? (
                  <>
                    <input
                      type="time"
                      value={ov.openTime || "10:00"}
                      onChange={(e) => {
                        const next = [...formData.dateOverrides];
                        next[idx] = { ...next[idx], openTime: e.target.value };
                        setFormData({ ...formData, dateOverrides: next });
                      }}
                      className="bg-background border border-border rounded-lg px-2 py-1.5 text-xs"
                    />
                    <input
                      type="time"
                      value={ov.closeTime || "16:00"}
                      onChange={(e) => {
                        const next = [...formData.dateOverrides];
                        next[idx] = { ...next[idx], closeTime: e.target.value };
                        setFormData({ ...formData, dateOverrides: next });
                      }}
                      className="bg-background border border-border rounded-lg px-2 py-1.5 text-xs"
                    />
                  </>
                ) : (
                  <span className="sm:col-span-2 text-xs text-muted-foreground italic">
                    Closed all day
                  </span>
                )}
                <input
                  type="text"
                  placeholder="Reason (e.g. Holiday)"
                  value={ov.reason || ""}
                  onChange={(e) => {
                    const next = [...formData.dateOverrides];
                    next[idx] = { ...next[idx], reason: e.target.value };
                    setFormData({ ...formData, dateOverrides: next });
                  }}
                  className="bg-background border border-border rounded-lg px-2 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setFormData({
                      ...formData,
                      dateOverrides: formData.dateOverrides.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-xs text-destructive hover:underline justify-self-end"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          {/* Salon Daily Breaks */}
          <div className="pt-4 border-t border-border space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-foreground">Salon Breaks</h3>
                <p className="text-xs text-muted-foreground">
                  Block recurring break times (e.g. lunch) from bookings.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setFormData((prev) => ({
                    ...prev,
                    breaks: [
                      ...prev.breaks,
                      { day: "Monday", startTime: "13:00", endTime: "14:00" },
                    ],
                  }))
                }
                className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-border hover:bg-accent"
              >
                + Add Break
              </button>
            </div>
            {formData.breaks.map((brk, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center p-3 rounded-xl border border-border bg-accent/20"
              >
                <CustomSelect
                  value={brk.day}
                  onChange={(val) => {
                    const next = [...formData.breaks];
                    next[idx] = { ...next[idx], day: val };
                    setFormData({ ...formData, breaks: next });
                  }}
                  options={["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map(
                    (d) => ({ value: d, label: d }),
                  )}
                />
                <input
                  type="time"
                  value={brk.startTime}
                  onChange={(e) => {
                    const next = [...formData.breaks];
                    next[idx] = { ...next[idx], startTime: e.target.value };
                    setFormData({ ...formData, breaks: next });
                  }}
                  className="bg-background border border-border rounded-lg px-2 py-1.5 text-xs"
                />
                <input
                  type="time"
                  value={brk.endTime}
                  onChange={(e) => {
                    const next = [...formData.breaks];
                    next[idx] = { ...next[idx], endTime: e.target.value };
                    setFormData({ ...formData, breaks: next });
                  }}
                  className="bg-background border border-border rounded-lg px-2 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setFormData({
                      ...formData,
                      breaks: formData.breaks.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-xs text-destructive hover:underline justify-self-end"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <div className="pt-5 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>Update your salon&apos;s basic info, contact details, and category.</span>
            </p>
            <button
              type="button"
              onClick={() => handleSaveSalon("Profile Information")}
              disabled={isUpdating}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs sm:text-sm px-6 py-2.5 rounded-xl shadow-sm hover:shadow transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
            >
              {isUpdating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Save Profile</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 3: LOCATION */}
      {activeTab === "location" && (
        <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 space-y-6 animate-in fade-in duration-200 shadow-xs max-w-4xl">
          <div className="border-b border-border pb-4">
            <h2 className="font-bold text-xl text-foreground flex items-center gap-2">
              <MapPin className="w-5 h-5 text-primary" />
              <span>Salon Location &amp; Map</span>
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Search and pin your salon address directly on Google Maps so customers can locate your business.
            </p>
          </div>

          <GoogleMapPicker
            lat={formData.location.coordinates[1]}
            lng={formData.location.coordinates[0]}
            addressLine1={formData.address.line1}
            onAddressLine1Change={(val) =>
              setFormData((prev) => ({ ...prev, address: { ...prev.address, line1: val } }))
            }
            addressLine2={formData.address.line2}
            onAddressLine2Change={(val) =>
              setFormData({
                ...formData,
                address: { ...formData.address, line2: val },
              })
            }
            onLocationSelect={handleLocationSelect}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {(
              [
                ["city", "City"],
                ["state", "State / Region"],
                ["postalCode", "Postal code"],
                ["country", "Country"],
              ] as const
            ).map(([key, label]) => (
              <div key={key} className="space-y-1.5">
                <label htmlFor={`address-${key}`} className="text-xs font-semibold text-foreground block">
                  {label}
                </label>
                <input
                  id={`address-${key}`}
                  type="text"
                  value={formData.address[key]}
                  onChange={(e) =>
                    setFormData({ ...formData, address: { ...formData.address, [key]: e.target.value } })
                  }
                  className="w-full bg-accent/50 border border-border rounded-xl px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>
            ))}
          </div>

          <div className="pt-5 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>Pin your salon on the map to help clients find you easily.</span>
            </p>
            <button
              type="button"
              onClick={() => handleSaveSalon("Location Details")}
              disabled={isUpdating}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs sm:text-sm px-6 py-2.5 rounded-xl shadow-sm hover:shadow transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
            >
              {isUpdating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Save Location</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: BUSINESS HOURS */}
      {activeTab === "hours" && (
        <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 space-y-6 animate-in fade-in duration-200 shadow-xs max-w-3xl">
          <div className="border-b border-border pb-4">
            <h2 className="font-bold text-xl text-foreground flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" />
              <span>Weekly Operating Hours</span>
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Configure your salon opening and closing hours for each day of the week.
            </p>
          </div>

          <div className="space-y-2.5">
            {formData.availability.map((dayItem, idx) => (
              <div
                key={dayItem.day}
                className="flex items-center justify-between p-3.5 rounded-xl border border-border bg-card/60 gap-4"
              >
                <div className="flex items-center gap-3 w-32 shrink-0">
                  <input
                    type="checkbox"
                    checked={dayItem.isAvailable}
                    onChange={() => handleAvailabilityToggle(idx)}
                    className="w-4 h-4 accent-primary rounded cursor-pointer"
                  />
                  <span className="text-xs sm:text-sm font-semibold text-foreground">
                    {dayItem.day}
                  </span>
                </div>

                {dayItem.isAvailable ? (
                  <div className="flex items-center gap-2 flex-1 justify-end">
                    <input
                      type="time"
                      value={dayItem.openTime}
                      onChange={(e) =>
                        handleAvailabilityTimeChange(idx, "openTime", e.target.value)
                      }
                      className="bg-accent/50 border border-border rounded-lg px-3 py-1.5 text-xs sm:text-sm text-foreground outline-none focus:ring-1 focus:ring-primary"
                    />
                    <span className="text-xs text-muted-foreground">to</span>
                    <input
                      type="time"
                      value={dayItem.closeTime}
                      onChange={(e) =>
                        handleAvailabilityTimeChange(idx, "closeTime", e.target.value)
                      }
                      className="bg-accent/50 border border-border rounded-lg px-3 py-1.5 text-xs sm:text-sm text-foreground outline-none focus:ring-1 focus:ring-primary"
                    />
                  </div>
                ) : (
                  <span className="text-xs text-muted-foreground italic text-right flex-1">
                    Closed
                  </span>
                )}
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label className="text-xs font-semibold text-foreground">
              Buffer Time Between Appointments (minutes)
            </label>
            <input
              type="number"
              min={0}
              max={120}
              value={formData.bufferMinutes}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  bufferMinutes: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-28 rounded-lg border border-input bg-background px-3 py-1.5 text-sm"
            />
          </div>

          {/* Specific-Date Opening Hour Overrides */}
          <div className="pt-4 border-t border-border space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Specific-Date Overrides &amp; Holidays
                </h3>
                <p className="text-xs text-muted-foreground">
                  Override opening hours or close the salon for specific dates.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setFormData((prev) => ({
                    ...prev,
                    dateOverrides: [
                      ...prev.dateOverrides,
                      {
                        date: new Date().toISOString().slice(0, 10),
                        isClosed: false,
                        openTime: "10:00",
                        closeTime: "16:00",
                        reason: "",
                      },
                    ],
                  }))
                }
                className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-border hover:bg-accent"
              >
                + Add Date Override
              </button>
            </div>
            {formData.dateOverrides.map((ov, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-6 gap-2 items-center p-3 rounded-xl border border-border bg-accent/20"
              >
                <input
                  type="date"
                  value={ov.date}
                  onChange={(e) => {
                    const next = [...formData.dateOverrides];
                    next[idx] = { ...next[idx], date: e.target.value };
                    setFormData({ ...formData, dateOverrides: next });
                  }}
                  className="bg-background border border-border rounded-lg px-2 py-1.5 text-xs"
                />
                <label className="flex items-center gap-1.5 text-xs">
                  <input
                    type="checkbox"
                    checked={ov.isClosed}
                    onChange={(e) => {
                      const next = [...formData.dateOverrides];
                      next[idx] = { ...next[idx], isClosed: e.target.checked };
                      setFormData({ ...formData, dateOverrides: next });
                    }}
                  />
                  Closed
                </label>
                {!ov.isClosed ? (
                  <>
                    <input
                      type="time"
                      value={ov.openTime || "10:00"}
                      onChange={(e) => {
                        const next = [...formData.dateOverrides];
                        next[idx] = { ...next[idx], openTime: e.target.value };
                        setFormData({ ...formData, dateOverrides: next });
                      }}
                      className="bg-background border border-border rounded-lg px-2 py-1.5 text-xs"
                    />
                    <input
                      type="time"
                      value={ov.closeTime || "16:00"}
                      onChange={(e) => {
                        const next = [...formData.dateOverrides];
                        next[idx] = { ...next[idx], closeTime: e.target.value };
                        setFormData({ ...formData, dateOverrides: next });
                      }}
                      className="bg-background border border-border rounded-lg px-2 py-1.5 text-xs"
                    />
                  </>
                ) : (
                  <span className="sm:col-span-2 text-xs text-muted-foreground italic">
                    Closed all day
                  </span>
                )}
                <input
                  type="text"
                  placeholder="Reason (e.g. Holiday)"
                  value={ov.reason || ""}
                  onChange={(e) => {
                    const next = [...formData.dateOverrides];
                    next[idx] = { ...next[idx], reason: e.target.value };
                    setFormData({ ...formData, dateOverrides: next });
                  }}
                  className="bg-background border border-border rounded-lg px-2 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setFormData({
                      ...formData,
                      dateOverrides: formData.dateOverrides.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-xs text-destructive hover:underline justify-self-end"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          {/* Salon Daily Breaks */}
          <div className="pt-4 border-t border-border space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-foreground">Salon Breaks</h3>
                <p className="text-xs text-muted-foreground">
                  Block recurring break times (e.g. lunch) from bookings.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setFormData((prev) => ({
                    ...prev,
                    breaks: [
                      ...prev.breaks,
                      { day: "Monday", startTime: "13:00", endTime: "14:00" },
                    ],
                  }))
                }
                className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-border hover:bg-accent"
              >
                + Add Break
              </button>
            </div>
            {formData.breaks.map((brk, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center p-3 rounded-xl border border-border bg-accent/20"
              >
                <CustomSelect
                  value={brk.day}
                  onChange={(val) => {
                    const next = [...formData.breaks];
                    next[idx] = { ...next[idx], day: val };
                    setFormData({ ...formData, breaks: next });
                  }}
                  options={["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map(
                    (d) => ({ value: d, label: d }),
                  )}
                />
                <input
                  type="time"
                  value={brk.startTime}
                  onChange={(e) => {
                    const next = [...formData.breaks];
                    next[idx] = { ...next[idx], startTime: e.target.value };
                    setFormData({ ...formData, breaks: next });
                  }}
                  className="bg-background border border-border rounded-lg px-2 py-1.5 text-xs"
                />
                <input
                  type="time"
                  value={brk.endTime}
                  onChange={(e) => {
                    const next = [...formData.breaks];
                    next[idx] = { ...next[idx], endTime: e.target.value };
                    setFormData({ ...formData, breaks: next });
                  }}
                  className="bg-background border border-border rounded-lg px-2 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setFormData({
                      ...formData,
                      breaks: formData.breaks.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-xs text-destructive hover:underline justify-self-end"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <div className="pt-5 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-primary shrink-0" />
              <span>Appointments can only be booked during your active hours.</span>
            </p>
            <button
              type="button"
              onClick={() => handleSaveSalon("Operating Hours")}
              disabled={isUpdating}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs sm:text-sm px-6 py-2.5 rounded-xl shadow-sm hover:shadow transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
            >
              {isUpdating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Save Operating Hours</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 5: PHOTOS */}
      {activeTab === "photos" && (
        <div className="bg-card border border-border rounded-2xl p-6 sm:p-8 space-y-6 animate-in fade-in duration-200 shadow-xs max-w-5xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-4">
            <div>
              <h2 className="font-bold text-xl text-foreground flex items-center gap-2">
                <ImageIcon className="w-5 h-5 text-primary" />
                <span>Salon Interior &amp; Gallery Photos</span>
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Upload and manage high-resolution photos of your salon space, styling stations, and interior layout.
              </p>
            </div>

            <label className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold text-xs px-5 py-2.5 rounded-xl shadow-md transition-all cursor-pointer inline-flex items-center gap-2 shrink-0">
              {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              <span>Upload New Photos</span>
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleMultiplePhotosUpload}
                disabled={isUploading}
                className="hidden"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {formData.photos.map((photoUrl, index) => (
              <div
                key={index}
                className="relative aspect-square rounded-2xl overflow-hidden border border-border group bg-accent shadow-2xs"
              >
                <Image
                  src={photoUrl}
                  alt={`Salon Photo ${index + 1}`}
                  fill
                  unoptimized
                  className="object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(photoUrl)}
                    className="bg-destructive text-white p-2 rounded-full shadow-lg hover:scale-110 transition-transform cursor-pointer"
                    title="Remove Photo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}

            <label className="border-2 border-dashed border-border hover:border-primary bg-accent/20 hover:bg-accent/40 rounded-2xl aspect-square flex flex-col items-center justify-center p-4 cursor-pointer transition-all text-center group">
              {isUploading ? (
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              ) : (
                <>
                  <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-1 group-hover:scale-110 transition-transform">
                    <Upload className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-semibold text-foreground">Upload Photos</span>
                </>
              )}
              <input
                type="file"
                multiple
                accept="image/*"
                onChange={handleMultiplePhotosUpload}
                className="hidden"
                disabled={isUploading}
              />
            </label>
          </div>

          <div className="pt-4 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <label className="text-xs font-semibold text-foreground">
              Buffer Time Between Appointments (minutes)
            </label>
            <input
              type="number"
              min={0}
              max={120}
              value={formData.bufferMinutes}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  bufferMinutes: Math.max(0, Number(e.target.value) || 0),
                }))
              }
              className="w-28 rounded-lg border border-input bg-background px-3 py-1.5 text-sm"
            />
          </div>

          {/* Specific-Date Opening Hour Overrides */}
          <div className="pt-4 border-t border-border space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-foreground">
                  Specific-Date Overrides &amp; Holidays
                </h3>
                <p className="text-xs text-muted-foreground">
                  Override opening hours or close the salon for specific dates.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setFormData((prev) => ({
                    ...prev,
                    dateOverrides: [
                      ...prev.dateOverrides,
                      {
                        date: new Date().toISOString().slice(0, 10),
                        isClosed: false,
                        openTime: "10:00",
                        closeTime: "16:00",
                        reason: "",
                      },
                    ],
                  }))
                }
                className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-border hover:bg-accent"
              >
                + Add Date Override
              </button>
            </div>
            {formData.dateOverrides.map((ov, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-6 gap-2 items-center p-3 rounded-xl border border-border bg-accent/20"
              >
                <input
                  type="date"
                  value={ov.date}
                  onChange={(e) => {
                    const next = [...formData.dateOverrides];
                    next[idx] = { ...next[idx], date: e.target.value };
                    setFormData({ ...formData, dateOverrides: next });
                  }}
                  className="bg-background border border-border rounded-lg px-2 py-1.5 text-xs"
                />
                <label className="flex items-center gap-1.5 text-xs">
                  <input
                    type="checkbox"
                    checked={ov.isClosed}
                    onChange={(e) => {
                      const next = [...formData.dateOverrides];
                      next[idx] = { ...next[idx], isClosed: e.target.checked };
                      setFormData({ ...formData, dateOverrides: next });
                    }}
                  />
                  Closed
                </label>
                {!ov.isClosed ? (
                  <>
                    <input
                      type="time"
                      value={ov.openTime || "10:00"}
                      onChange={(e) => {
                        const next = [...formData.dateOverrides];
                        next[idx] = { ...next[idx], openTime: e.target.value };
                        setFormData({ ...formData, dateOverrides: next });
                      }}
                      className="bg-background border border-border rounded-lg px-2 py-1.5 text-xs"
                    />
                    <input
                      type="time"
                      value={ov.closeTime || "16:00"}
                      onChange={(e) => {
                        const next = [...formData.dateOverrides];
                        next[idx] = { ...next[idx], closeTime: e.target.value };
                        setFormData({ ...formData, dateOverrides: next });
                      }}
                      className="bg-background border border-border rounded-lg px-2 py-1.5 text-xs"
                    />
                  </>
                ) : (
                  <span className="sm:col-span-2 text-xs text-muted-foreground italic">
                    Closed all day
                  </span>
                )}
                <input
                  type="text"
                  placeholder="Reason (e.g. Holiday)"
                  value={ov.reason || ""}
                  onChange={(e) => {
                    const next = [...formData.dateOverrides];
                    next[idx] = { ...next[idx], reason: e.target.value };
                    setFormData({ ...formData, dateOverrides: next });
                  }}
                  className="bg-background border border-border rounded-lg px-2 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setFormData({
                      ...formData,
                      dateOverrides: formData.dateOverrides.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-xs text-destructive hover:underline justify-self-end"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          {/* Salon Daily Breaks */}
          <div className="pt-4 border-t border-border space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-foreground">Salon Breaks</h3>
                <p className="text-xs text-muted-foreground">
                  Block recurring break times (e.g. lunch) from bookings.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  setFormData((prev) => ({
                    ...prev,
                    breaks: [
                      ...prev.breaks,
                      { day: "Monday", startTime: "13:00", endTime: "14:00" },
                    ],
                  }))
                }
                className="text-xs font-semibold px-3 py-1.5 rounded-lg border border-border hover:bg-accent"
              >
                + Add Break
              </button>
            </div>
            {formData.breaks.map((brk, idx) => (
              <div
                key={idx}
                className="grid grid-cols-1 sm:grid-cols-4 gap-2 items-center p-3 rounded-xl border border-border bg-accent/20"
              >
                <CustomSelect
                  value={brk.day}
                  onChange={(val) => {
                    const next = [...formData.breaks];
                    next[idx] = { ...next[idx], day: val };
                    setFormData({ ...formData, breaks: next });
                  }}
                  options={["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"].map(
                    (d) => ({ value: d, label: d }),
                  )}
                />
                <input
                  type="time"
                  value={brk.startTime}
                  onChange={(e) => {
                    const next = [...formData.breaks];
                    next[idx] = { ...next[idx], startTime: e.target.value };
                    setFormData({ ...formData, breaks: next });
                  }}
                  className="bg-background border border-border rounded-lg px-2 py-1.5 text-xs"
                />
                <input
                  type="time"
                  value={brk.endTime}
                  onChange={(e) => {
                    const next = [...formData.breaks];
                    next[idx] = { ...next[idx], endTime: e.target.value };
                    setFormData({ ...formData, breaks: next });
                  }}
                  className="bg-background border border-border rounded-lg px-2 py-1.5 text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setFormData({
                      ...formData,
                      breaks: formData.breaks.filter((_, i) => i !== idx),
                    })
                  }
                  className="text-xs text-destructive hover:underline justify-self-end"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>

          <div className="pt-5 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="text-xs text-muted-foreground">
              Total {formData.photos.length} photo(s) in gallery
            </span>
            <button
              type="button"
              onClick={() => handleSaveSalon("Gallery Photos")}
              disabled={isUpdating}
              className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold text-xs sm:text-sm px-6 py-2.5 rounded-xl shadow-sm hover:shadow transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
            >
              {isUpdating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>Save Gallery Photos</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
