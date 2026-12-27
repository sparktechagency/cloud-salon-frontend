"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import { GooglePlacesInput, GooglePlaceResult } from "@/components/ui/google-places-input";
import { fastGeocode, fastReverseGeocode } from "@/lib/geocode";
import { useGetAllProfessionalQuery } from "@/features/profesional/profesionalApi";
import { useGetAllCategoryQuery } from "@/features/category/category";
import { ArrowRight, ChevronLeft, ChevronRight, Scissors, Search, User, X } from "lucide-react";
import AgeGroupPicker, { useAgeGroups } from "@/components/shared/AgeGroupPicker";
import BottomCtaBanner from "@/components/shared/BottomCtaBanner";
import Pager from "@/components/shared/Pager";
import ProfessionalCard from "@/components/professionals/ProfessionalCard";
import ProviderTypeFilter, { toProviderType } from "@/components/professionals/ProviderTypeFilter";
import { useUrlFilters } from "@/hooks/use-url-filters";

const GOOGLE_PLACES_GEOCODE_TYPES = ["geocode"];

function ProfessionalsContent() {
  const setFilters = useUrlFilters();
  const searchParams = useSearchParams();
  const categoryScrollRef = useRef<HTMLDivElement>(null);

  const urlServiceCategory = searchParams.get("serviceCategory") || searchParams.get("category") || searchParams.get("categoryId") || "";
  const urlSubCategory = searchParams.get("subCategory") || "";
  const urlSearchTerm = searchParams.get("searchTerm") || searchParams.get("q") || "";
  const urlAgeGroup = searchParams.get("ageGroup") === "all" ? "" : searchParams.get("ageGroup") || "";
  const providerType = toProviderType(searchParams.get("providerType"));
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const [searchText, setSearchText] = useState(urlSearchTerm);
  useEffect(() => setSearchText(urlSearchTerm), [urlSearchTerm]);

  const urlLatitude = searchParams.get("latitude") || "";
  const urlLongitude = searchParams.get("longitude") || "";

  const [locationAddress, setLocationAddress] = useState("");
  const [latitude, setLatitude] = useState<number | string | null>(urlLatitude || null);
  const [longitude, setLongitude] = useState<number | string | null>(urlLongitude || null);

  const { data: categoriesRes } = useGetAllCategoryQuery({
    entityType: "service",
    ...(urlAgeGroup ? { ageGroup: urlAgeGroup } : {}),
  });
  const allCategories: any[] = Array.isArray(categoriesRes?.data) ? categoriesRes.data : [];
  const parentIdOf = (cat: any) => cat.parentCategory?._id || cat.parentCategory || "";
  const categoriesList = allCategories.filter((cat) => !parentIdOf(cat));
  const subCategoriesList = allCategories.filter((cat) => parentIdOf(cat) && parentIdOf(cat) === urlServiceCategory);
  const { ageGroups } = useAgeGroups();
  const nameOf = (id: string) => allCategories.find((cat) => cat._id === id)?.name || "Selected category";

  useEffect(() => {
    if (!urlLatitude && !urlLongitude) {
      setLocationAddress("");
      setLatitude(null);
      setLongitude(null);
      try {
        sessionStorage.removeItem("professionals_search_address");
      } catch {}
    } else {
      setLatitude(urlLatitude);
      setLongitude(urlLongitude);
      try {
        const saved = sessionStorage.getItem("professionals_search_address");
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

  const { data: professionalsRes, isLoading, isFetching, isError } = useGetAllProfessionalQuery({
    page,
    limit: 12,
    providerType,
    searchTerm: urlSearchTerm,
    serviceCategory: urlServiceCategory,
    subCategory: urlSubCategory,
    ageGroup: urlAgeGroup,
    latitude: activeLat,
    longitude: activeLng,
  });

  const handlePlaceSelect = (place: GooglePlaceResult) => {
    setLocationAddress(place.address);
    setLatitude(place.lat);
    setLongitude(place.lng);

    try {
      sessionStorage.setItem("professionals_search_address", place.address);
    } catch {}

    setFilters({ latitude: place.lat, longitude: place.lng });
  };

  const handleSearch = async () => {
    let currentLat = latitude;
    let currentLng = longitude;

    // Fast geocode using Google Maps JS SDK (in-memory) instead of slow Nominatim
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
        sessionStorage.setItem("professionals_search_address", locationAddress.trim());
      } catch {}
    }

    setFilters({ latitude: currentLat, longitude: currentLng });
  };

  const handleSelectCategory = (catId: string) => {
    setFilters({ serviceCategory: catId, category: "", categoryId: "", subCategory: "" });
  };

  const handleScrollNext = () => {
    if (categoryScrollRef.current) {
      const { scrollLeft, scrollWidth, clientWidth } = categoryScrollRef.current;
      if (scrollLeft + clientWidth >= scrollWidth - 20) {
        categoryScrollRef.current.scrollTo({ left: 0, behavior: "smooth" });
      } else {
        categoryScrollRef.current.scrollBy({ left: 300, behavior: "smooth" });
      }
    }
  };

  const handleScrollPrev = () => {
    if (categoryScrollRef.current) {
      categoryScrollRef.current.scrollBy({ left: -300, behavior: "smooth" });
    }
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
      sessionStorage.removeItem("professionals_search_address");
    } catch {}
    setFilters({ latitude: "", longitude: "" });
  };

  const clearAllFilters = () => {
    setLocationAddress("");
    setLatitude(null);
    setLongitude(null);
    try {
      sessionStorage.removeItem("professionals_search_address");
    } catch {}
    setFilters({
      latitude: "", longitude: "", serviceCategory: "", category: "", categoryId: "", subCategory: "",
      searchTerm: "", q: "", ageGroup: "", providerType: "",
    });
  };

  const rawData = Array.isArray(professionalsRes?.data) ? professionalsRes.data : [];

  const total = professionalsRes?.pagination?.total ?? rawData.length;

  const chips = [
    urlSearchTerm && { label: `Search: "${urlSearchTerm}"`, clear: () => setFilters({ searchTerm: "", q: "" }) },
    urlAgeGroup && {
      label: `Age group: ${ageGroups.find((group) => group.key === urlAgeGroup)?.label || urlAgeGroup}`,
      clear: () => setFilters({ ageGroup: "" }),
    },
    urlServiceCategory && { label: `Category: ${nameOf(urlServiceCategory)}`, clear: () => handleSelectCategory("") },
    urlSubCategory && { label: `Type: ${nameOf(urlSubCategory)}`, clear: () => setFilters({ subCategory: "" }) },
    activeLat && activeLng && {
      label: `Location: ${locationAddress || `${activeLat}, ${activeLng}`}`,
      clear: clearSearch,
    },
  ].filter(Boolean) as { label: string; clear: () => void }[];
  const hasFilters = chips.length > 0 || Boolean(providerType);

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
                  src="/images/cards/professionals.jpg"
                  alt="The Cloud Salon Top Professionals & Specialists"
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
                  <span className="text-foreground font-semibold">Professionals</span>
                </div>

                {/* Tagline Ribbon */}
                <div className="flex items-center gap-2 text-[10px] sm:text-xs font-bold text-[#D99722] uppercase tracking-[0.18em]">
                  <span className="w-6 h-[2px] bg-[#D99722] inline-block" />
                  <span>VERIFIED BEAUTY &amp; GROOMING SPECIALISTS</span>
                </div>

                {/* Headline */}
                <div className="space-y-1">
                  <h1 className="font-extrabold text-2xl sm:text-3xl lg:text-3xl xl:text-4xl 2xl:text-5xl leading-[1.15] tracking-tight text-[#1C1C1E] dark:text-white">
                    Discover top talent. <br />
                    <span className="text-[#D99722]">Book your specialist.</span>
                  </h1>
                  <p className="text-xs sm:text-sm text-muted-foreground font-normal max-w-lg leading-relaxed">
                    Connect with vetted hairstylists, estheticians, barbers, and nail artists with transparent starting rates.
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
                              sessionStorage.removeItem("professionals_search_address");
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
                      <span className="hidden sm:inline">Find Specialists</span>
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
      <section className="container mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-12 space-y-5 sm:space-y-8">
        {/* Category Carousel Pills Bar */}
        <div className="relative flex items-center gap-2">
          <button
            type="button"
            onClick={handleScrollPrev}
            className="hidden sm:flex items-center justify-center w-10 h-10 rounded-xl bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-accent shrink-0 transition-all cursor-pointer shadow-xs"
            aria-label="Scroll left"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div
            ref={categoryScrollRef}
            className="flex-1 flex items-center gap-2.5 overflow-x-auto scrollbar-none scroll-smooth py-1"
            style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          >
            <button
              type="button"
              onClick={() => handleSelectCategory("")}
              className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap transition-all border cursor-pointer ${!urlServiceCategory
                ? "bg-[#D99722] text-white border-[#D99722] shadow-md shadow-[#D99722]/20 scale-102"
                : "bg-card hover:bg-accent text-foreground border-border/80"
                }`}
            >
              All Categories
            </button>

            {categoriesList.map((cat: any) => {
              const catId = String(cat._id || cat.id);
              const catName = cat.name || cat.title || "Category";
              const isActive = String(urlServiceCategory) === catId;

              return (
                <button
                  key={catId}
                  type="button"
                  onClick={() => handleSelectCategory(catId)}
                  className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-bold whitespace-nowrap transition-all border cursor-pointer ${isActive
                    ? "bg-[#D99722] text-white border-[#D99722] shadow-md shadow-[#D99722]/20 scale-102"
                    : "bg-card hover:bg-accent text-foreground border-border/80"
                    }`}
                >
                  {catName}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleScrollNext}
            className="hidden sm:flex items-center justify-center w-10 h-10 rounded-xl bg-card border border-border text-muted-foreground hover:text-foreground hover:bg-accent shrink-0 transition-all cursor-pointer shadow-xs"
            aria-label="Scroll right"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {subCategoriesList.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {[{ _id: "", name: "All types" }, ...subCategoriesList].map((cat) => {
              const active = cat._id === urlSubCategory;
              return (
                <button
                  key={cat._id || "all"}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilters({ subCategory: cat._id })}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? "bg-[#D99722] text-white border-[#D99722]"
                      : "bg-card text-foreground border-border hover:border-[#D99722]/50"
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        )}

        {/* Filters */}
        <div className="bg-card p-4 sm:p-5 rounded-2xl border border-border shadow-xs space-y-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="space-y-2">
              <h2 className="text-xs font-bold text-muted-foreground">How they work</h2>
              <ProviderTypeFilter value={providerType} onChange={(value) => setFilters({ providerType: value })} />
            </div>
            <div className="space-y-2">
              <h2 className="text-xs font-bold text-muted-foreground">Age group</h2>
              <AgeGroupPicker
                single
                allLabel="All ages"
                value={urlAgeGroup ? [urlAgeGroup] : []}
                onChange={(keys) => setFilters({ ageGroup: keys[0] || "" })}
              />
            </div>
          </div>
          <form
            className="flex items-center gap-2 max-w-xl"
            onSubmit={(event) => {
              event.preventDefault();
              setFilters({ searchTerm: searchText.trim(), q: "" });
            }}
          >
            <div className="flex-1 flex items-center gap-2 h-10 px-3 rounded-xl bg-accent/40 border border-border/50 focus-within:border-[#D99722]">
              <Search className="w-4 h-4 text-muted-foreground shrink-0" />
              <input
                type="search"
                aria-label="Search by name, service or salon"
                placeholder="Name, service or salon"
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
              <span className="font-bold text-foreground">{total}</span>{" "}
              {total === 1 ? "professional" : "professionals"}
              {isFetching && <span className="text-[#D99722] font-semibold animate-pulse"> · Updating...</span>}
            </p>
            {chips.map((chip) => (
              <span
                key={chip.label}
                className="bg-[#D99722]/10 text-[#D99722] border border-[#D99722]/20 text-[11px] font-semibold px-3 py-1 rounded-full flex items-center gap-1.5"
              >
                {chip.label}
                <button type="button" onClick={chip.clear} className="hover:text-foreground cursor-pointer" aria-label={`Remove ${chip.label}`}>
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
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

        {/* Content Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div key={n} className="bg-card rounded-2xl h-96 border border-border animate-pulse" />
            ))}
          </div>
        ) : rawData.length === 0 ? (
          <div className="bg-card rounded-3xl p-8 sm:p-16 text-center border border-border space-y-4 max-w-lg mx-auto shadow-xs">
            <div className="w-16 h-16 rounded-full bg-[#D99722]/15 text-[#D99722] flex items-center justify-center mx-auto">
              <User className="w-8 h-8" />
            </div>
            <h4 className="text-lg font-bold text-foreground">{isError ? "Professionals could not be loaded" : "No professionals found"}</h4>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {isError
                ? "Please try again in a moment."
                : hasFilters
                  ? "Try another type, age group, category or location."
                  : "No professional is listed yet."}
            </p>
            {hasFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="px-6 py-2.5 bg-[#D99722] hover:bg-[#C2841B] text-white text-xs font-bold rounded-xl transition-colors cursor-pointer"
              >
                Clear all filters
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
            {rawData.map((item: any, idx: number) => (
              <ProfessionalCard key={`${item.professional?._id || item._id}-${item.salon?._id || idx}`} item={item} />
            ))}
          </div>
        )}
        <Pager
          page={page}
          totalPages={professionalsRes?.pagination?.totalPage || 1}
          onChange={(next) => setFilters({ page: next })}
        />

        <BottomCtaBanner
          icon={Scissors}
          badgeText="FOR INDEPENDENT SPECIALISTS"
          title="Are you an independent beauty specialist?"
          description="Learn how Cloud Salon helps you set up a verified portfolio, accept instant online bookings, manage your calendar, and grow your independent clientele."
          buttonText="See How It Works"
          buttonHref="/how-it-works?role=professionals"
        />
      </section>
    </div>
  );
}

export default function ProfessionalsPage() {
  return (
    <Suspense fallback={<div className="text-center py-20 text-muted-foreground">Loading verified professionals...</div>}>
      <ProfessionalsContent />
    </Suspense>
  );
}
