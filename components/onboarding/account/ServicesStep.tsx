"use client";

import { useState } from "react";
import { CheckCircle2, Plus } from "lucide-react";
import ServiceForm, { ServiceItem } from "@/components/services/ServiceForm";
import { useGetMyServicesQuery } from "@/features/services/servicesApi";
import { StepActions } from "./StepShell";

export default function ServicesStep({
  showRadius,
  onDone,
  onSkip,
}: {
  showRadius: boolean;
  onDone: () => void;
  onSkip: () => void;
}) {
  const { data, isLoading } = useGetMyServicesQuery({});
  const services: ServiceItem[] = Array.isArray(data?.data) ? data.data : [];
  const [isAdding, setIsAdding] = useState(false);

  if (isLoading) return <div className="h-40 rounded-xl bg-accent/40 animate-pulse" />;

  if (services.length === 0 || isAdding) {
    return (
      <div className="space-y-4">
        <ServiceForm
          showRadius={showRadius}
          submitLabel={isAdding ? "Add service" : "Save service"}
          onSaved={() => setIsAdding(false)}
          onCancel={isAdding ? () => setIsAdding(false) : undefined}
        />
        {!isAdding && (
          <button
            type="button"
            onClick={onSkip}
            className="text-xs font-medium text-muted-foreground hover:text-foreground cursor-pointer"
          >
            Add services later
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <ul className="space-y-2">
        {services.map((service) => (
          <li
            key={service._id}
            className="flex items-center justify-between gap-3 p-3 rounded-xl border border-border bg-card text-sm"
          >
            <span className="flex items-center gap-2 min-w-0">
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
              <span className="font-semibold truncate">{service.name}</span>
            </span>
            <span className="text-xs text-muted-foreground shrink-0">
              ${service.priceInUSD} · {service.durationInMinutes} min
            </span>
          </li>
        ))}
      </ul>
      <button
        type="button"
        onClick={() => setIsAdding(true)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D99722] hover:underline cursor-pointer"
      >
        <Plus className="w-3.5 h-3.5" /> Add another service
      </button>
      <StepActions onClick={onDone} label="Continue" />
    </div>
  );
}
