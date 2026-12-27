"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Building2, X } from "lucide-react";
import Pager from "@/components/shared/Pager";
import SalonCard from "@/components/salons/SalonCard";
import SalonCategoryFilter from "@/components/salons/SalonCategoryFilter";
import { useGetAllSalonsQuery } from "@/features/salon/salonApi";
import { useUrlFilters } from "@/hooks/use-url-filters";

export default function SalonsTab() {
  const searchParams = useSearchParams();
  const setFilters = useUrlFilters();

  const searchTerm = searchParams.get("searchTerm") || searchParams.get("q") || "";
  const locationName = searchParams.get("location") || searchParams.get("loc") || "";
  const category = searchParams.get("salonCategory") || "";
  const page = Math.max(1, Number(searchParams.get("page")) || 1);

  const { data: salonsRes, isLoading } = useGetAllSalonsQuery({
    page,
    limit: 12,
    searchTerm,
    category,
    latitude: searchParams.get("latitude") || "",
    longitude: searchParams.get("longitude") || "",
  });
  const salons: any[] = Array.isArray(salonsRes?.data) ? salonsRes.data : [];
  const total = salonsRes?.pagination?.total ?? salons.length;

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      <div className="bg-card p-4 rounded-2xl border border-border shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-foreground">
              {isLoading ? "Loading salons..." : `${total} ${total === 1 ? "salon" : "salons"}`}
            </h3>
            {[searchTerm && `"${searchTerm}"`, locationName].filter(Boolean).map((label) => (
              <span
                key={label}
                className="bg-[#D99722]/10 text-[#D99722] border border-[#D99722]/20 text-[11px] font-semibold px-2.5 py-0.5 rounded-full"
              >
                {label}
              </span>
            ))}
            {(searchTerm || locationName) && (
              <button
                type="button"
                onClick={() =>
                  setFilters({ searchTerm: "", q: "", latitude: "", longitude: "", location: "", loc: "" })
                }
                className="text-[11px] font-bold text-red-500 hover:underline flex items-center gap-0.5 cursor-pointer"
              >
                <X className="w-3 h-3" /> Clear
              </button>
            )}
          </div>
          <Link
            href="/workspaces"
            className="text-xs font-semibold text-[#D99722] hover:underline inline-flex items-center gap-1"
          >
            Looking for a workspace to rent? <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <SalonCategoryFilter value={category} onChange={(id) => setFilters({ salonCategory: id })} />
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="bg-card rounded-2xl h-80 border border-border animate-pulse" />
          ))}
        </div>
      ) : salons.length === 0 ? (
        <div className="bg-card rounded-2xl p-12 text-center border border-border space-y-3">
          <Building2 className="w-10 h-10 text-muted-foreground mx-auto" />
          <h4 className="text-base font-bold text-foreground">No salons found</h4>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            No salon matches these filters. Try another salon type or location.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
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
    </div>
  );
}
