"use client";

import Link from "next/link";
import { ArrowRight, Users } from "lucide-react";
import ChairImage from "@/components/shared/ChairImage";
import { useAgeGroups } from "@/components/shared/AgeGroupPicker";

export default function ServicesForAllAges() {
  const { ageGroups, isLoading, isError } = useAgeGroups();
  if (!isLoading && (isError || ageGroups.length === 0)) return null;

  return (
    <section className="bg-background text-foreground py-4 sm:py-16 lg:py-20 transition-colors duration-200 mb-0">
      <div className="container mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-6 sm:mb-14">
          <span className="text-xs font-semibold text-primary uppercase tracking-[0.2em] block mb-2 sm:mb-3">
            EVERYONE IS WELCOME
          </span>
          <h2 className="text-xl sm:text-3xl lg:text-4xl font-bold text-foreground mb-3 sm:mb-4">
            Services for all ages
          </h2>
          <p className="text-xs sm:text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Choose an age group to see the services and professionals that fit.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
          {isLoading
            ? [1, 2, 3, 4].map((n) => (
                <div key={n} className="h-64 rounded-xl bg-card border border-border animate-pulse" />
              ))
            : ageGroups.map((group) => (
                <Link
                  key={group.key}
                  href={`/services?ageGroup=${encodeURIComponent(group.key)}`}
                  className="group bg-card border border-border rounded-xl overflow-hidden hover:shadow-xl transition-all duration-300 hover:-translate-y-1 flex flex-col"
                >
                  <div className="relative h-48 overflow-hidden">
                    <ChairImage
                      src={group.image}
                      alt={group.label}
                      size="lg"
                      fallbackIcon={<Users className="w-6 h-6 text-[#D99722]" />}
                    />
                    {group.ageRange && (
                      <span className="absolute z-[2] top-3 left-3 text-[10px] font-bold px-2.5 py-1 rounded-full bg-black/70 text-white">
                        Ages {group.ageRange}
                      </span>
                    )}
                  </div>
                  <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-1.5">
                      <h3 className="text-lg font-semibold text-foreground">{group.label}</h3>
                      {group.description && (
                        <p className="text-sm text-muted-foreground leading-relaxed">{group.description}</p>
                      )}
                    </div>
                    <span className="inline-flex items-center gap-1 text-xs font-semibold text-primary">
                      See services <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                    </span>
                  </div>
                </Link>
              ))}
        </div>

        <div className="text-center mt-10 sm:mt-12">
          <Link
            href="/services?ageGroup=all"
            className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg font-semibold text-sm hover:bg-primary/90 transition-colors shadow-sm"
          >
            Browse all services <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </section>
  );
}
