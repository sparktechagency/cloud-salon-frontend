"use client";

import { useSearchParams } from "next/navigation";
import { User, X } from "lucide-react";
import AgeGroupPicker from "@/components/shared/AgeGroupPicker";
import Pager from "@/components/shared/Pager";
import ProfessionalCard from "@/components/professionals/ProfessionalCard";
import ProviderTypeFilter, { toProviderType } from "@/components/professionals/ProviderTypeFilter";
import { useGetAllProfessionalQuery } from "@/features/profesional/profesionalApi";
import { useUrlFilters } from "@/hooks/use-url-filters";

export default function ProfessionalsTab() {
  const setFilters = useUrlFilters();
  const searchParams = useSearchParams();

  const searchTerm = searchParams.get("searchTerm") || searchParams.get("q") || "";
  const latitude = searchParams.get("latitude") || "";
  const longitude = searchParams.get("longitude") || "";
  const locationName = searchParams.get("location") || searchParams.get("loc") || "";

  const providerType = toProviderType(searchParams.get("providerType"));
  const ageGroup = searchParams.get("ageGroup") === "all" ? "" : searchParams.get("ageGroup") || "";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const { data: professionalsRes, isLoading } = useGetAllProfessionalQuery({
    page,
    limit: 12,
    searchTerm,
    latitude,
    longitude,
    providerType,
    ageGroup,
    serviceCategory: searchParams.get("serviceCategory") || "",
    subCategory: searchParams.get("subCategory") || "",
  });

  const clearSearch = () =>
    setFilters({ searchTerm: "", q: "", latitude: "", longitude: "", location: "", loc: "" });

  const rawData = Array.isArray(professionalsRes?.data) ? professionalsRes.data : [];

  const total = professionalsRes?.pagination?.total ?? rawData.length;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-card p-4 rounded-2xl border border-border shadow-xs">
        <div>
          <h3 className="text-sm font-bold text-foreground">Beauty &amp; grooming professionals</h3>
          <p className="text-xs text-muted-foreground">{isLoading ? "Loading..." : `${total} available`}</p>

          {(searchTerm || locationName) && (
            <div className="flex flex-wrap items-center gap-2 mt-2">
              {searchTerm && (
                <span className="bg-primary/10 text-primary border border-primary/20 text-[11px] font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  Term: "{searchTerm}"
                </span>
              )}
              {locationName && (
                <span className="bg-[#D99722]/10 text-[#D99722] border border-[#D99722]/20 text-[11px] font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  Loc: {locationName}
                </span>
              )}
              <button
                type="button"
                onClick={clearSearch}
                className="text-[11px] font-bold text-red-500 hover:underline flex items-center gap-0.5 ml-1 cursor-pointer"
              >
                <X className="w-3 h-3" />
                Clear
              </button>
            </div>
          )}
        </div>

        <ProviderTypeFilter value={providerType} onChange={(value) => setFilters({ providerType: value })} />
      </div>
      <AgeGroupPicker
        single
        allLabel="All ages"
        value={ageGroup ? [ageGroup] : []}
        onChange={(keys) => setFilters({ ageGroup: keys[0] || "" })}
      />

      {/* Content Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-card rounded-2xl h-80 border border-border animate-pulse" />
          ))}
        </div>
      ) : rawData.length === 0 ? (
        <div className="bg-card rounded-2xl p-12 text-center border border-border space-y-3">
          <User className="w-10 h-10 text-muted-foreground mx-auto" />
          <h4 className="text-base font-bold text-foreground">No Professionals Found</h4>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            No professional matches these filters. Try another type, age group or location.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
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
    </div>
  );
}
