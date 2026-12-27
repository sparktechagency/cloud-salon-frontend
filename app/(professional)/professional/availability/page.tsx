"use client";

import { Clock } from "lucide-react";
import AvailabilityEditor from "@/components/professional/AvailabilityEditor";

export default function ProfessionalAvailabilityPage() {
  return (
    <div className="max-w-4xl space-y-6 pb-16">
      <div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-foreground flex items-center gap-2.5">
          <Clock className="w-7 h-7 text-[#D99722]" />
          Availability
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground mt-1">
          The hours customers can book you, where you work, and how far you travel.
        </p>
      </div>
      <AvailabilityEditor />
    </div>
  );
}
