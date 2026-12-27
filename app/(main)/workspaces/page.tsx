"use client";

import { useState, useMemo, useEffect, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Armchair,
  Building2,
  MapPin,
  Search,
  Calendar,
  Sparkles,
  CheckCircle2,
  X,
  Heart,
  Star,
  Loader2,
  Clock,
  ShieldCheck,
  ChevronLeft,
  ArrowRight,
  Plus,
} from "lucide-react";
import { motion } from "framer-motion";
import WorkspaceCard from "@/components/workspaces/WorkspaceCard";
import { GooglePlacesInput, GooglePlaceResult } from "@/components/ui/google-places-input";
import { fastGeocode, fastReverseGeocode } from "@/lib/geocode";
import { useGetAllChairsQuery } from "@/features/chair/chairApi";
import BottomCtaBanner from "@/components/shared/BottomCtaBanner";

const GOOGLE_PLACES_GEOCODE_TYPES = ["geocode"];

function WorkspacesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const urlLatitude = searchParams.get("latitude") || "";
  const urlLongitude = searchParams.get("longitude") || "";

  const [locationAddress, setLocationAddress] = useState("");
  const [latitude, setLatitude] = useState<number | string | null>(urlLatitude || null);
  const [longitude, setLongitude] = useState<number | string | null>(urlLongitude || null);

  const [page, setPage] = useState(1);

  useEffect(() => {
    if (!urlLatitude && !urlLongitude) {
      setLocationAddress("");
      setLatitude(null);
      setLongitude(null);
      try {
        sessionStorage.removeItem("workspaces_search_address");
      } catch {}
    } else {
      setLatitude(urlLatitude);
      setLongitude(urlLongitude);
      try {
        const saved = sessionStorage.getItem("workspaces_search_address");
        if (saved) {
          setLocationAddress(saved);
        } else {
          fastReverseGeocode(urlLatitude, urlLongitude).then((addr) => {
            if (addr) setLocationAddress(addr);
          });
        }
      } catch {}
    }
  }, [urlLatitude, urlLongitude]);

  useEffect(() => {
    const handlePopState = () => {
      const sp = new URLSearchParams(window.location.search);
      setLatitude(sp.get("latitude") || null);
      setLongitude(sp.get("longitude") || null);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  // Compute active coordinates immediately from state for 0ms query dispatch
  const activeLat = latitude !== null && latitude !== "" ? String(latitude) : urlLatitude;
  const activeLng = longitude !== null && longitude !== "" ? String(longitude) : urlLongitude;

  // Fetch chairs from API using coordinates
  const queryParams: Record<string, any> = {
    page,
    limit: 12,
    status: "active",
  };
  if (activeLat) queryParams.latitude = activeLat;
  if (activeLng) queryParams.longitude = activeLng;

  const { data: chairsRes, isLoading, isFetching } = useGetAllChairsQuery(queryParams);

  const handlePlaceSelect = (place: GooglePlaceResult) => {
    setLocationAddress(place.address);
    setLatitude(place.lat);
    setLongitude(place.lng);

    try {
      sessionStorage.setItem("workspaces_search_address", place.address);
    } catch {}

    const params = new URLSearchParams();
    if (place.lat != null) params.set("latitude", String(place.lat));
    if (place.lng != null) params.set("longitude", String(place.lng));

    const queryStr = params.toString();
    const targetUrl = queryStr ? `/workspaces?${queryStr}` : "/workspaces";
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", targetUrl);
    }
    router.replace(targetUrl, { scroll: false });
  };

  const handleSearch = async () => {
    let currentLat = latitude;
    let currentLng = longitude;

    if ((!currentLat || !currentLng) && locationAddress.trim()) {
      const geo = await fastGeocode(locationAddress.trim());
      if (geo) {
        currentLat = geo.lat;
        currentLng = geo.lng;
        setLatitude(currentLat);
        setLongitude(currentLng);
      }
    }

    if (locationAddress.trim()) {
      try {
        sessionStorage.setItem("workspaces_search_address", locationAddress.trim());
      } catch {}
    }

    const params = new URLSearchParams();
    if (currentLat != null) params.set("latitude", String(currentLat));
    if (currentLng != null) params.set("longitude", String(currentLng));

    const queryStr = params.toString();
    const targetUrl = queryStr ? `/workspaces?${queryStr}` : "/workspaces";
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", targetUrl);
    }
    router.replace(targetUrl, { scroll: false });
  };

  const clearSearch = () => {
    setLocationAddress("");
    setLatitude(null);
    setLongitude(null);
    try {
      sessionStorage.removeItem("workspaces_search_address");
    } catch {}
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", "/workspaces");
    }
    router.replace("/workspaces", { scroll: false });
  };

  const rawChairs = Array.isArray(chairsRes?.data) ? chairsRes.data : [];
  const pagination = chairsRes?.pagination || {
    total: rawChairs.length,
    limit: 12,
    page: 1,
    totalPage: 1,
  };

  // Filter for active chairs
  const filteredChairs = useMemo(() => {
    let result = [...rawChairs];
    result = result.filter(
      (item: any) => (item.status || item.chair?.status || "active").toLowerCase() === "active"
    );
    return result;
  }, [rawChairs]);

  return (
    <div className="min-h-screen bg-background text-foreground pb-10 sm:pb-20">
      {/* =========================================================================
          FIGMA HERO SECTION (Matching Home & Services Page Arched Frame)
      ========================================================================= */}
      <section className="w-full relative bg-white dark:bg-[#121214] border-b border-border/40 overflow-hidden transition-colors duration-200">
        {/* Subtle Animated Ambient Glow in Background */}
        <div className="absolute top-1/4 left-[-5%] w-96 h-96 bg-[#D99722]/8 rounded-full blur-3xl pointer-events-none -z-10 animate-pulse" />

        {/* Hero Content Wrapper with Max Width for Large Displays */}
        <div className="w-full max-w-[1920px] mx-auto relative">
          {/* Desktop Golden Arc Frame Pinned to Viewport Right-0 */}
          <div className="hidden lg:flex absolute top-0 lg:h-[380px] 2xl:h-[542px] -mt-1 right-0 w-[calc(52vw)] xl:w-[calc(55vw)] 2xl:w-[55%] max-w-[1056px] rounded-l-full border-l-[25px] border-t-[3.5px] border-b-[3.5px] border-[#D99722] shadow-2xl overflow-hidden bg-[#121110] items-stretch z-0">
          <div className="w-full relative overflow-hidden h-full">
            <motion.div
              animate={{ scale: [1, 1.035, 1] }}
              transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
              className="w-full h-full relative"
            >
              <Image
                src="/images/hero/images.png"
                alt="The Cloud Salon Dedicated Workspaces & Chair Rentals"
                fill
                className="object-cover"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/35 via-transparent to-transparent pointer-events-none" />
            </motion.div>
          </div>
        </div>

        {/* Main Grid Container for Left Content */}
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center min-h-0 sm:min-h-[440px] lg:min-h-[370px] 2xl:min-h-[535px] py-6 sm:py-8 lg:py-0">
            <div className="lg:col-span-5 xl:col-span-5 2xl:col-span-5 space-y-2.5 lg:space-y-2 2xl:space-y-3.5 text-left relative z-20">
              {/* Breadcrumb */}
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Link
                  href="/"
                  className="flex items-center gap-1 hover:text-foreground transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                  <span>Home</span>
                </Link>
                <span>/</span>
                <span className="text-foreground font-semibold">Workspaces</span>
              </div>

              {/* Tagline Ribbon */}
              <div className="flex items-center gap-2 text-[10px] sm:text-xs font-bold text-[#D99722] uppercase tracking-[0.18em]">
                <span className="w-6 h-[2px] bg-[#D99722] inline-block" />
                <span>SALON OWNER WORKSPACES &amp; CHAIR RENTALS</span>
              </div>

              {/* Headline */}
              <div className="space-y-1">
                <h1 className="font-extrabold text-2xl sm:text-3xl lg:text-3xl xl:text-4xl 2xl:text-5xl leading-[1.15] tracking-tight text-[#1C1C1E] dark:text-white">
                  Find your workspace. <br />
                  <span className="text-[#D99722]">Grow your business.</span>
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground font-normal max-w-lg leading-relaxed">
                  Find and book dedicated salon chairs, barber booths, and private workspaces hosted by certified salon owners.
                </p>
              </div>

              {/* Search Bar (Area / Location Autocomplete) */}
              <div className="pt-1.5 w-full max-w-152">
                <div className="bg-card border border-border shadow-xl rounded-2xl p-1.5 sm:p-2 flex items-center gap-2 w-full">
                  <div className="flex-1 min-w-0">
                    <GooglePlacesInput
                      placeholder="Search by city, town, or street..."
                      value={locationAddress}
                      types={GOOGLE_PLACES_GEOCODE_TYPES}
                      onPlaceSelectAction={handlePlaceSelect}
                      onTextChange={(val) => {
                        setLocationAddress(val);
                        if (!val.trim()) {
                          setLatitude(null);
                          setLongitude(null);
                          try {
                            sessionStorage.removeItem("workspaces_search_address");
                          } catch {}
                          if (urlLatitude || urlLongitude || latitude || longitude) {
                            if (typeof window !== "undefined") {
                              window.history.replaceState(null, "", "/workspaces");
                            }
                            router.replace("/workspaces", { scroll: false });
                          }
                        }
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") handleSearch();
                      }}
                      className="!h-10 !rounded-xl !bg-accent/40 !border-border/50 focus:!border-[#D99722] focus:!bg-background text-xs sm:text-sm"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleSearch}
                    className="px-4 sm:px-5 py-2.5 rounded-xl bg-[#D99722] hover:bg-[#C2841B] text-white text-xs sm:text-sm font-bold shadow-md transition-all flex items-center justify-center gap-1.5 shrink-0 cursor-pointer active:scale-95"
                  >
                    <span className="sm:hidden">Search</span>
                    <span className="hidden sm:inline">Find Workspaces</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Dual Action Buttons: List a Workspace & Book a Workspace */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1 w-full">
                <Link
                  href="/business/chairs-space"
                  className="w-full sm:w-auto px-4 py-2.5 sm:px-5 sm:py-2.5 rounded-xl bg-card border border-border hover:border-[#D99722]/60 hover:bg-accent text-foreground font-semibold text-xs sm:text-sm shadow-xs transition-all flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer active:scale-98"
                >
                  <Plus className="w-4 h-4 text-[#D99722] shrink-0" />
                  <span>List a Workspace</span>
                </Link>

                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById("available-workspaces");
                    if (el) {
                      el.scrollIntoView({ behavior: "smooth" });
                    }
                  }}
                  className="w-full sm:w-auto px-4 py-2.5 sm:px-5 sm:py-2.5 rounded-xl bg-[#D99722] hover:bg-[#C2841B] text-white font-semibold text-xs sm:text-sm shadow-md transition-all flex items-center justify-center gap-1.5 sm:gap-2 cursor-pointer active:scale-98"
                >
                  <Armchair className="w-4 h-4 shrink-0" />
                  <span>Book a Workspace</span>
                  <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                </button>
              </div>
            </div>

            {/* Spacer for Right Column on Desktop Grid */}
            <div className="hidden lg:block lg:col-span-7 xl:col-span-7 2xl:col-span-7" />
          </div>
        </div>
        </div>
      </section>

      {/* Main Content Area */}
      <div id="available-workspaces" className="container mx-auto px-4 sm:px-6 lg:px-8 pt-5 sm:pt-8 space-y-4 sm:space-y-6">

        {/* Results Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card p-4 rounded-2xl border border-border shadow-xs">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Armchair className="w-5 h-5 text-[#D99722]" />
              <h2 className="text-base sm:text-lg font-bold text-foreground">
                Available Workspaces ({pagination.total})
              </h2>
            </div>

            {activeLat && activeLng && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="bg-[#D99722]/10 text-[#D99722] border border-[#D99722]/20 text-[11px] font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  Location: {locationAddress || `${activeLat}, ${activeLng}`}
                  <button
                    type="button"
                    onClick={clearSearch}
                    className="hover:text-foreground ml-1 cursor-pointer"
                    title="Clear location filter"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
                <button
                  type="button"
                  onClick={clearSearch}
                  className="text-[11px] font-bold text-red-500 hover:underline flex items-center gap-0.5 ml-1 cursor-pointer"
                >
                  <X className="w-3 h-3" />
                  Reset Filters
                </button>
              </div>
            )}
          </div>
          {isFetching && (
            <span className="text-xs text-[#D99722] animate-pulse">Updating...</span>
          )}
        </div>

        {/* Workspaces Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div
                key={n}
                className="bg-card border border-border rounded-lg overflow-hidden h-96 animate-pulse"
              />
            ))}
          </div>
        ) : filteredChairs.length === 0 ? (
          <div className="p-8 sm:p-16 text-center bg-card border border-border rounded-xl flex flex-col items-center justify-center space-y-4 my-5 sm:my-8">
            <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center text-muted-foreground">
              <Armchair className="w-6 h-6" />
            </div>
            <div className="space-y-3">
              <h3 className="text-lg font-bold text-foreground">
                No workspaces found
              </h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                No active workspaces were found matching your criteria. Try adjusting your location or clearing filters.
              </p>
              {urlLatitude && urlLongitude && (
                <button
                  type="button"
                  onClick={clearSearch}
                  className="px-5 py-2 rounded-xl bg-[#D99722] hover:bg-[#C2841B] text-white text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5"
                >
                  <span>Clear All Filters</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {filteredChairs.map((item: any) => (
              <WorkspaceCard key={item._id} workspace={item} />
            ))}
          </div>
        )}

        {/* Pagination Section */}
        {pagination.totalPage > 1 && (
          <div className="flex items-center justify-center gap-2 mt-8 sm:mt-12 pt-5 sm:pt-6 border-t border-border/40">
            <button
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              disabled={page <= 1}
              className="px-4 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-foreground disabled:opacity-40 disabled:cursor-not-allowed hover:bg-accent transition-colors cursor-pointer"
            >
              Previous
            </button>

            <span className="text-xs font-medium text-muted-foreground px-3">
              Page <strong className="text-foreground">{page}</strong> of{" "}
              <strong className="text-foreground">{pagination.totalPage}</strong>
            </span>

            <button
              onClick={() => setPage((p) => Math.min(p + 1, pagination.totalPage))}
              disabled={page >= pagination.totalPage}
              className="px-4 py-2 rounded-xl border border-border bg-card text-xs font-semibold text-foreground disabled:opacity-40 disabled:cursor-not-allowed hover:bg-accent transition-colors cursor-pointer"
            >
              Next
            </button>
          </div>
        )}

        <BottomCtaBanner
          icon={Armchair}
          badgeText="FOR FREELANCE SPECIALISTS"
          title="Looking to rent a salon chair or workspace?"
          description="Learn how independent stylists find luxury salon chairs, book flexible daily or weekly rentals, and serve clients on their own terms."
          buttonText="See How It Works"
          buttonHref="/how-it-works?role=professionals"
        />
      </div>

    </div>
  );
}

export default function WorkspacesPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-background" />}>
      <WorkspacesContent />
    </Suspense>
  );
}
