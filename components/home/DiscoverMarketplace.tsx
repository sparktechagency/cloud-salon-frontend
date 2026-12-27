"use client";

import Link from "next/link";
import { ArrowRight, User } from "lucide-react";
import { useGetAllProfessionalQuery } from "@/features/profesional/profesionalApi";
import ProfessionalCard from "@/components/professionals/ProfessionalCard";

export default function DiscoverMarketplace() {
  const { data: prosRes, isLoading } = useGetAllProfessionalQuery({});

  const rawData = Array.isArray(prosRes?.data) ? prosRes.data.slice(0, 8) : [];

  return (
    <section className="container mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <span className="text-xs font-bold text-[#D99722] uppercase tracking-widest block mb-1">
            DISCOVER OUR PROFESSIONALS
          </span>
          <h2 className="text-2xl sm:text-4xl font-bold text-foreground">
            Find your perfect beauty experience
          </h2>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1 font-normal">
            Explore top rated specialists, master colorists, and beauty professionals.
          </p>
        </div>
        <Link
          href="/professionals"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-md border border-border bg-card text-xs font-semibold text-foreground hover:bg-accent hover:border-[#D99722] transition-all w-full sm:w-auto"
        >
          <span>Browse all professionals</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#D99722]" />
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="bg-card rounded-2xl h-80 border border-border animate-pulse" />
          ))}
        </div>
      ) : rawData.length === 0 ? (
        <div className="bg-card rounded-2xl p-12 text-center border border-border space-y-3">
          <User className="w-10 h-10 text-muted-foreground mx-auto" />
          <h4 className="text-base font-bold text-foreground">No Specialists Found</h4>
          <p className="text-xs text-muted-foreground max-w-md mx-auto">
            No active professional specialists were found at the moment.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {rawData.map((item: any, idx: number) => (
            <ProfessionalCard key={`${item.professional?._id || item._id}-${item.salon?._id || idx}`} item={item} />
          ))}
        </div>
      )}
    </section>
  );
}
