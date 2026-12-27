"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { useGetAllSalonsQuery } from "@/features/salon/salonApi";
import SalonCard from "@/components/salons/SalonCard";

export default function SalonsNearYou() {
  const { data: salonsRes, isLoading } = useGetAllSalonsQuery({});

  const displaySalons: any[] = Array.isArray(salonsRes?.data) ? salonsRes.data.slice(0, 8) : [];

  return (
    <section className="container mx-auto px-4 sm:px-6 lg:px-8 py-2 sm:py-6">
      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <span className="text-xs font-bold text-[#D99722] uppercase tracking-widest block mb-1">
            DISCOVER OUR SALONS
          </span>
          <h2 className="text-2xl sm:text-4xl font-bold text-foreground">
            Discover great salons
          </h2>
          <p className="text-xs text-muted-foreground mt-1">
            Explore salons, boutique studios, and beauty centers.
          </p>
        </div>
        <Link
          href="/salons"
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 sm:py-3 rounded-md border border-border bg-card text-xs font-semibold text-foreground hover:bg-accent hover:border-[#D99722] transition-all w-full sm:w-auto"
        >
          <span>Browse all salons</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#D99722]" />
        </Link>
      </div>

      {/* Salons Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {[1, 2, 3,4].map((n) => (
            <div key={n} className="bg-card rounded-2xl h-80 border border-border animate-pulse" />
          ))}
        </div>
      ) : displaySalons.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
          {displaySalons.map((salon) => (
            <SalonCard key={salon._id} salon={salon} />
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-card rounded-2xl border border-border space-y-2">
          <p className="text-sm font-bold text-foreground">
            No Salons Available
          </p>
          <p className="text-xs text-muted-foreground">No active salons were found at the moment.</p>
        </div>
      )}
    </section>
  );
}
