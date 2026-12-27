"use client";

import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Building2, Search, X, ChevronLeft, ArrowRight } from "lucide-react";
import Image from "next/image";
import { motion } from "framer-motion";
import Pager from "@/components/shared/Pager";
import SalonCard from "@/components/salons/SalonCard";
import SalonCategoryFilter from "@/components/salons/SalonCategoryFilter";
import { useUrlFilters } from "@/hooks/use-url-filters";
import Link from "next/link";
import { GooglePlacesInput, GooglePlaceResult } from "@/components/ui/google-places-input";
import { fastGeocode, fastReverseGeocode } from "@/lib/geocode";
import { useGetAllSalonsQuery } from "@/features/salon/salonApi";
import BottomCtaBanner from "@/components/shared/BottomCtaBanner";

const GOOGLE_PLACES_GEOCODE_TYPES = ["geocode"];

function SalonsContent() {
  const setFilters = useUrlFilters();
  const searchParams = useSearchParams();

  const urlSearchTerm = searchParams.get("searchTerm") || "";
  const urlCategory = searchParams.get("category") || "";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);
  const [searchText, setSearchText] = useState(urlSearchTerm);
  useEffect(() => setSearchText(urlSearchTerm), [urlSearchTerm]);

  const urlLatitude = searchParams.get("latitude") || "";
  const urlLongitude = searchParams.get("longitude") || "";

  const [locationAddress, setLocationAddress] = useState("");
  const [latitude, setLatitude] = useState<number | string | null>(urlLatitude || null);
  const [longitude, setLongitude] = useState<number | string | null>(urlLongitude || null);

  useEffect(() => {
    if (!urlLatitude && !urlLongitude) {
      setLocationAddress("");
      setLatitude(null);
      setLongitude(null);
      try {
        sessionStorage.removeItem("salons_search_address");
      } catch {}
    } else {
      setLatitude(urlLatitude);
      setLongitude(urlLongitude);
      try {
        const saved = sessionStorage.getItem("salons_search_address");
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

  // Compute active coordinates immediately from local state for 0ms query dispatch
  const activeLat = latitude !== null && latitude !== "" ? String(latitude) : urlLatitude;
  const activeLng = longitude !== null && longitude !== "" ? String(longitude) : urlLongitude;
  const [distanceMiles, setDistanceMiles] = useState<string>("10");

  const queryParams: Record<string, string | number> = {
    page,
    limit: 12,
    searchTerm: urlSearchTerm,
    category: urlCategory,
  };
  if (activeLat) queryParams.latitude = activeLat;
  if (activeLng) queryParams.longitude = activeLng;
  if (activeLat && activeLng && distanceMiles) {
    queryParams.distance = distanceMiles;
    queryParams.unit = "miles";
  }

  // API Queries
  const { data: salonsRes, isLoading: isSalonsLoading, isFetching, isError } = useGetAllSalonsQuery(queryParams);

  const handlePlaceSelect = (place: GooglePlaceResult) => {
    setLocationAddress(place.address);
    setLatitude(place.lat);
    setLongitude(place.lng);

    try {
      sessionStorage.setItem("salons_search_address", place.address);
    } catch {}

    setFilters({ latitude: place.lat, longitude: place.lng });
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
        sessionStorage.setItem("salons_search_address", locationAddress.trim());
      } catch {}
    }

    setFilters({ latitude: currentLat, longitude: currentLng });
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  const clearSearch = () => {
    setLocationAddress("");
    setLatitude(null);
    setLongitude(null);
    try {
      sessionStorage.removeItem("salons_search_address");
    } catch {}
    setFilters({ latitude: "", longitude: "" });
  };

  const clearAllFilters = () => {
    clearSearch();
    setFilters({ latitude: "", longitude: "", searchTerm: "", category: "" });
  };

  const salons: any[] = Array.isArray(salonsRes?.data) ? salonsRes.data : [];
  const total = salonsRes?.pagination?.total ?? salons.length;
  const hasLocation = Boolean(activeLat && activeLng);
  const hasFilters = hasLocation || Boolean(urlSearchTerm || urlCategory);

  return (
    <div className="min-h-screen bg-background text-foreground select-none transition-colors duration-200">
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
                src="/images/cards/businesses.jpg"
                alt="The Cloud Salon Luxury Salons & Studios"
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
                <span className="text-foreground font-semibold">Salons</span>
              </div>

              {/* Tagline Ribbon */}
              <div className="flex items-center gap-2 text-[10px] sm:text-xs font-bold text-[#D99722] uppercase tracking-[0.18em]">
                <span className="w-6 h-[2px] bg-[#D99722] inline-block" />
                <span>VERIFIED SALONS &amp; BOUTIQUES</span>
              </div>

              {/* Headline */}
              <div className="space-y-1">
                <h1 className="font-extrabold text-2xl sm:text-3xl lg:text-3xl xl:text-4xl 2xl:text-5xl leading-[1.15] tracking-tight text-[#1C1C1E] dark:text-white">
                  Discover top salons. <br />
                  <span className="text-[#D99722]">Elevate your experience.</span>
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground font-normal max-w-lg leading-relaxed">
                  Explore luxury salons, hair studios, and grooming spaces near you with instant booking.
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
                            sessionStorage.removeItem("salons_search_address");
                          } catch {}
                          if (urlLatitude || urlLongitude || latitude || longitude) {
                            setFilters({ latitude: "", longitude: "" });
                          }
                        }
                      }}
                      onKeyDown={handleKeyDown}
                      className="!h-10 !rounded-xl !bg-accent/40 !border-border/50 focus:!border-[#D99722] focus:!bg-background text-xs sm:text-sm"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handleSearch}
                    className="px-4 sm:px-5 py-2.5 rounded-xl bg-[#D99722] hover:bg-[#C2841B] text-white text-xs sm:text-sm font-bold shadow-md transition-all flex items-center justify-center gap-1.5 shrink-0 cursor-pointer active:scale-95"
                  >
                    <span className="sm:hidden">Search</span>
                    <span className="hidden sm:inline">Find Salons</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Spacer for Right Column on Desktop Grid */}
            <div className="hidden lg:block lg:col-span-7 xl:col-span-7 2xl:col-span-7" />
          </div>
        </div>
        </div>
      </section>

      {/* Main Content Area */}
      <section className="container mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-12 space-y-4 sm:space-y-6">
        {/* Filters */}
        <div className="bg-card p-4 sm:p-5 rounded-2xl border border-border shadow-xs space-y-4">
          <SalonCategoryFilter value={urlCategory} onChange={(id) => setFilters({ category: id })} />
          <form
            className="flex items-center gap-2 max-w-xl"
            onSubmit={(event) => {
              event.preventDefault();
              setFilters({ searchTerm: searchText.trim() });
            }}
          >
            <div className="flex-1 flex items-center gap-2 h-10 px-3 rounded-xl bg-accent/40 border border-border/50 focus-within:border-[#D99722]">
              <Search className="w-4 h-4 text-muted-foreground shrink-0" />
              <input
                type="search"
                aria-label="Search salons by name"
                placeholder="Salon name"
                value={searchText}
                onChange={(event) => setSearchText(event.target.value)}
                className="w-full bg-transparent text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="h-10 px-4 rounded-xl border border-border bg-card hover:bg-accent text-xs font-bold text-foreground cursor-pointer"
            >
              Search
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-border/60">
            <p className="text-xs text-muted-foreground mr-1">
              <span className="font-bold text-foreground">{total}</span> {total === 1 ? "salon" : "salons"}
              {isFetching && <span className="text-[#D99722] font-semibold animate-pulse"> · Updating...</span>}
            </p>
            {hasLocation && (
              <>
                <span className="text-xs text-muted-foreground">within</span>
                {["3", "5", "10"].map((miles) => (
                  <button
                    key={miles}
                    type="button"
                    aria-pressed={distanceMiles === miles}
                    onClick={() => setDistanceMiles(miles)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      distanceMiles === miles
                        ? "bg-[#D99722] text-white border-[#D99722]"
                        : "bg-background text-muted-foreground border-border hover:text-foreground"
                    }`}
                  >
                    {miles} mi
                  </button>
                ))}
                <span className="text-xs text-muted-foreground">
                  of {locationAddress || `${activeLat}, ${activeLng}`}
                </span>
              </>
            )}
            {hasFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="text-xs font-bold text-red-500 hover:underline flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Reset filters
              </button>
            )}
          </div>
        </div>

        {isSalonsLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {[1, 2, 3, 4].map((n) => (
              <div key={n} className="bg-card rounded-2xl h-80 border border-border animate-pulse" />
            ))}
          </div>
        ) : salons.length === 0 ? (
          <div className="bg-card rounded-2xl p-8 sm:p-12 text-center border border-border space-y-3">
            <Building2 className="w-10 h-10 text-muted-foreground mx-auto" />
            <h4 className="text-base font-bold text-foreground">
              {isError ? "Salons could not be loaded" : "No salons found"}
            </h4>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              {isError
                ? "Please try again in a moment."
                : hasFilters
                  ? "Try another salon type, name or location."
                  : "No salon is listed yet."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {salons.map((salon) => (
              <SalonCard key={salon._id} salon={salon} />
            ))}
          </div>
        )}
        <Pager
          page={page}
          totalPages={salonsRes?.pagination?.totalPage || 1}
          onChange={(next) => setFilters({ page: next })}
        />

        <BottomCtaBanner
          icon={Building2}
          badgeText="FOR SALON BUSINESSES"
          title="Do you own or manage a beauty salon?"
          description="Discover how easy it is to list your salon storefront, rent out vacant styling chairs, organize staff schedules, and attract new local clients."
          buttonText="See How It Works"
          buttonHref="/how-it-works?role=businesses"
        />
      </section>
    </div>
  );
}

export default function SalonsPage() {
  return (
    <Suspense fallback={<div className="text-center py-10">Loading Salons...</div>}>
      <SalonsContent />
    </Suspense>
  );
}
