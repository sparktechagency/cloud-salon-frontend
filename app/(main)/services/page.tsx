"use client";

import { useEffect, useState, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { ArrowRight, ChevronLeft, Clock, Loader2, Search, Sparkles, X } from "lucide-react";
import AgeGroupPicker, { useAgeGroups } from "@/components/shared/AgeGroupPicker";
import BottomCtaBanner from "@/components/shared/BottomCtaBanner";
import ChairImage from "@/components/shared/ChairImage";
import Pager from "@/components/shared/Pager";
import { useGetAllCategoryQuery } from "@/features/category/category";
import { useGetAllServicesQuery } from "@/features/services/servicesApi";
import { usePreferredAgeGroup } from "@/hooks/use-preferred-age-group";
import { useUrlFilters } from "@/hooks/use-url-filters";

const SERVICES_PER_PAGE = 12;

function ServicesContent() {
  const searchParams = useSearchParams();
  const setFilters = useUrlFilters();

  const searchTerm = searchParams.get("searchTerm") || searchParams.get("search") || searchParams.get("q") || "";
  const category = searchParams.get("category") || "";
  const subCategory = searchParams.get("subCategory") || "";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  // No age group in the URL: start with the customer's own. "all" is an explicit choice for everyone.
  const preferredAgeGroup = usePreferredAgeGroup();
  const urlAgeGroup = searchParams.get("ageGroup");
  const ageGroup = urlAgeGroup === "all" ? "" : urlAgeGroup || preferredAgeGroup;
  const { ageGroups } = useAgeGroups();
  const ageLabel = ageGroups.find((group) => group.key === ageGroup)?.label || "";

  const [searchQuery, setSearchQuery] = useState(searchTerm);
  useEffect(() => setSearchQuery(searchTerm), [searchTerm]);

  const { data: categoriesRes, isLoading: areCategoriesLoading } = useGetAllCategoryQuery({
    entityType: "service",
    ...(ageGroup ? { ageGroup } : {}),
  });
  const categories: any[] = Array.isArray(categoriesRes?.data) ? categoriesRes.data : [];
  const parentIdOf = (cat: any) => cat.parentCategory?._id || cat.parentCategory || "";
  const childrenOf = (id: string) => categories.filter((cat) => parentIdOf(cat) === id);
  const term = searchTerm.toLowerCase();
  const matches = (cat: any) => cat.name.toLowerCase().includes(term);
  const topCategories = categories.filter(
    (cat) => !parentIdOf(cat) && (!term || matches(cat) || childrenOf(cat._id).some(matches))
  );
  const subCategories = category ? childrenOf(category) : [];

  const {
    data: servicesRes,
    isLoading: areServicesLoading,
    isFetching: areServicesFetching,
    isError: isServicesError,
  } = useGetAllServicesQuery({
    page,
    limit: SERVICES_PER_PAGE,
    searchTerm,
    category,
    subCategory,
    ageGroup,
  });
  const services: any[] = Array.isArray(servicesRes?.data) ? servicesRes.data : [];
  const totalServices = servicesRes?.pagination?.total ?? services.length;

  const professionalsHref = (filters: Record<string, string> = {}) => {
    const params = new URLSearchParams();
    Object.entries({ ageGroup, ...filters }).forEach(([key, value]) => value && params.set(key, value));
    const query = params.toString();
    return query ? `/professionals?${query}` : "/professionals";
  };

  const pill = (active: boolean) =>
    `px-4 py-2 rounded-full text-xs font-bold transition-colors shrink-0 cursor-pointer border whitespace-nowrap ${
      active
        ? "bg-[#D99722] text-white border-[#D99722]"
        : "bg-card hover:border-[#D99722]/50 border-border text-foreground"
    }`;
  const isFiltered = Boolean(searchTerm || category || subCategory || ageGroup);
  const resetFilters = () =>
    setFilters({ searchTerm: "", search: "", q: "", category: "", subCategory: "", ageGroup: "all" });

  return (
    <div className="min-h-screen bg-background text-foreground transition-colors duration-200 pb-10 sm:pb-20">
      {/* =========================================================================
          FIGMA HERO SECTION (Matching Home Page Arched Frame & Client Reference)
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
                alt="The Cloud Salon Professionals & Styling"
                fill
                className="object-cover"
                priority
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black/30 via-transparent to-transparent pointer-events-none" />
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
                <span className="text-foreground font-semibold">Services</span>
              </div>

              {/* Tagline Ribbon */}
              <div className="flex items-center gap-2 text-[10px] sm:text-xs font-bold text-[#D99722] uppercase tracking-[0.18em]">
                <span className="w-6 h-[2px] bg-[#D99722] inline-block" />
                <span>PROFESSIONALS AT THE CLOUD SALON</span>
              </div>

              {/* Headline matching client reference image */}
              <div className="space-y-1">
                <h1 className="font-extrabold text-2xl sm:text-3xl lg:text-3xl xl:text-4xl 2xl:text-5xl leading-[1.15] tracking-tight text-[#1C1C1E] dark:text-white">
                  Find your professional. <br />
                  <span className="text-[#D99722]">Love your look.</span>
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground font-normal max-w-lg leading-relaxed">
                  Connect with local beauty professionals and explore their services.
                </p>
              </div>

              {/* Search Bar */}
              <div className="pt-1.5 w-full max-w-lg">
                <div className="bg-card border border-border shadow-xl rounded-2xl p-1.5 sm:p-2 flex items-center gap-2">
                  <div className="flex-1 flex items-center gap-2.5 px-3 py-2 bg-accent/40 rounded-xl border border-border/50 focus-within:border-[#D99722] focus-within:bg-background transition-all">
                    <Search className="w-4 h-4 text-muted-foreground shrink-0" />
                    <input
                      type="text"
                      placeholder="Service or specialty (e.g. Hair, Nails)..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") setFilters({ searchTerm: searchQuery.trim() });
                      }}
                      className="w-full bg-transparent text-xs sm:text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchQuery("");
                          setFilters({ searchTerm: "" });
                        }}
                        className="text-muted-foreground hover:text-foreground p-0.5 cursor-pointer"
                        title="Clear search"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setFilters({ searchTerm: searchQuery.trim() })}
                    className="px-5 py-2.5 rounded-xl bg-[#D99722] hover:bg-[#C2841B] text-white text-xs sm:text-sm font-bold transition-colors shrink-0 cursor-pointer"
                  >
                    Search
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

      <section className="container mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-12 space-y-10">
        {/* Filters */}
        <div className="space-y-5">
          <div className="space-y-2">
            <h2 className="text-xs font-bold text-muted-foreground">Who is the service for?</h2>
            <AgeGroupPicker
              single
              allLabel="All ages"
              value={ageGroup ? [ageGroup] : []}
              onChange={(keys) => setFilters({ ageGroup: keys[0] || "all", category: "", subCategory: "" })}
            />
            {!urlAgeGroup && preferredAgeGroup && (
              <p className="text-xs text-muted-foreground">
                Showing your age group from{" "}
                <Link href="/customer/settings" className="text-[#D99722] font-semibold hover:underline">
                  your settings
                </Link>
                .
              </p>
            )}
          </div>

          {topCategories.length > 0 && (
            <div className="space-y-2">
              <h2 className="text-xs font-bold text-muted-foreground">Category</h2>
              <div className="flex gap-2 overflow-x-auto sm:flex-wrap scrollbar-none py-1">
                <button type="button" className={pill(!category)} onClick={() => setFilters({ category: "", subCategory: "" })}>
                  All categories
                </button>
                {topCategories.map((cat) => (
                  <button
                    key={cat._id}
                    type="button"
                    className={pill(category === cat._id)}
                    onClick={() => setFilters({ category: cat._id, subCategory: "" })}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
              {subCategories.length > 0 && (
                <div className="flex gap-2 overflow-x-auto sm:flex-wrap scrollbar-none py-1">
                  <button type="button" className={pill(!subCategory)} onClick={() => setFilters({ subCategory: "" })}>
                    All types
                  </button>
                  {subCategories.map((cat) => (
                    <button
                      key={cat._id}
                      type="button"
                      className={pill(subCategory === cat._id)}
                      onClick={() => setFilters({ subCategory: cat._id })}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Services */}
        <div className="space-y-5">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
                {ageLabel ? `Services for ${ageLabel.toLowerCase()}` : "Services"}
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                {areServicesFetching
                  ? "Loading services..."
                  : `${totalServices} ${totalServices === 1 ? "service" : "services"}${searchTerm ? ` for "${searchTerm}"` : ""}`}
              </p>
            </div>
            <Link
              href={professionalsHref({ serviceCategory: category, subCategory, searchTerm })}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D99722] hover:bg-[#C2841B] text-white text-xs font-bold transition-colors"
            >
              See professionals <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {areServicesLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="h-36 rounded-xl border border-border bg-card animate-pulse" />
              ))}
            </div>
          ) : services.length === 0 ? (
            <div className="p-10 text-center bg-card border border-border rounded-2xl space-y-3">
              <Search className="w-8 h-8 text-[#D99722] mx-auto" />
              <h3 className="text-base font-bold text-foreground">
                {isServicesError ? "Services could not be loaded" : "No services found"}
              </h3>
              <p className="text-xs sm:text-sm text-muted-foreground">
                {isServicesError
                  ? "Please try again in a moment."
                  : isFiltered
                    ? "Try another age group, category or search word."
                    : "No professional has listed a service yet."}
              </p>
              {isFiltered && !isServicesError && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="px-4 py-2 rounded-xl bg-accent hover:bg-accent/80 text-foreground text-xs font-semibold cursor-pointer"
                >
                  Clear filters
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {services.map((service) => {
                const provider = typeof service.createdBy === "object" ? service.createdBy : null;
                const providerName = `${provider?.firstName || ""} ${provider?.lastName || ""}`.trim();
                return (
                  <Link
                    key={service._id}
                    href={provider?._id ? `/professionals/${provider._id}` : professionalsHref({ searchTerm: service.name })}
                    className="p-4 rounded-xl border border-border bg-card hover:border-[#D99722]/60 transition-colors flex flex-col justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <p className="text-[11px] font-semibold text-[#D99722]">
                        {[service.category?.name, service.subCategory?.name].filter(Boolean).join(" · ")}
                      </p>
                      <h3 className="font-bold text-sm text-foreground">{service.name}</h3>
                      <p className="text-xs text-muted-foreground line-clamp-2">{service.description}</p>
                    </div>
                    <div className="flex items-center justify-between gap-3 text-xs pt-3 border-t border-border/50">
                      <span className="text-muted-foreground truncate">{providerName}</span>
                      <span className="flex items-center gap-2 shrink-0">
                        <span className="flex items-center gap-1 text-muted-foreground">
                          <Clock className="w-3.5 h-3.5" /> {service.durationInMinutes} min
                        </span>
                        <span className="font-bold text-[#D99722]">${service.priceInUSD}</span>
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
          <Pager
            page={page}
            totalPages={servicesRes?.pagination?.totalPage || 1}
            onChange={(next) => setFilters({ page: next })}
          />
        </div>

        {/* Categories */}
        {(areCategoriesLoading || topCategories.length > 0) && (
          <div className="space-y-5">
            <div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">Browse by category</h2>
              <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                Pick a category to see who offers it{ageLabel ? ` for ${ageLabel.toLowerCase()}` : ""}.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
              {areCategoriesLoading
                ? [1, 2, 3, 4].map((n) => (
                    <div key={n} className="h-64 rounded-2xl border border-border bg-card animate-pulse" />
                  ))
                : topCategories.map((cat) => (
                    <article
                      key={cat._id}
                      className="bg-card rounded-2xl overflow-hidden border border-border hover:border-[#D99722]/60 transition-colors flex flex-col"
                    >
                      <Link href={professionalsHref({ serviceCategory: cat._id })} className="relative block h-40 overflow-hidden">
                        <ChairImage src={cat.image} alt={cat.name} iconType="scissors" size="lg" />
                      </Link>
                      <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                        <div className="space-y-2">
                          <h3 className="text-base font-bold text-foreground">{cat.name}</h3>
                          {cat.description && (
                            <p className="text-xs text-muted-foreground line-clamp-2">{cat.description}</p>
                          )}
                          <div className="flex flex-wrap gap-1.5">
                            {childrenOf(cat._id).map((child) => (
                              <Link
                                key={child._id}
                                href={professionalsHref({ serviceCategory: cat._id, subCategory: child._id })}
                                className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-accent border border-border hover:border-[#D99722]/60 hover:text-[#D99722] transition-colors"
                              >
                                {child.name}
                              </Link>
                            ))}
                          </div>
                        </div>
                        <Link
                          href={professionalsHref({ serviceCategory: cat._id })}
                          className="w-full py-2.5 px-3 rounded-xl bg-accent hover:bg-[#D99722] hover:text-white text-xs font-semibold flex items-center justify-between transition-colors"
                        >
                          Find professionals <ArrowRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </article>
                  ))}
            </div>
          </div>
        )}

        <BottomCtaBanner
          icon={Sparkles}
          badgeText="HOW IT WORKS FOR CLIENTS"
          title="New to booking beauty services on Cloud Salon?"
          description="Explore our step-by-step guide on discovering trusted specialists, viewing transparent pricing, choosing your ideal appointment time, and booking with confidence."
          buttonText="See How It Works"
          buttonHref="/how-it-works?role=customers"
        />
      </section>
    </div>
  );
}

export default function ServicesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background flex items-center justify-center text-muted-foreground">
          <Loader2 className="w-8 h-8 animate-spin text-[#D99722]" />
        </div>
      }
    >
      <ServicesContent />
    </Suspense>
  );
}
