"use client";

const PROVIDER_TYPES = [
  { value: "", label: "All" },
  { value: "independent", label: "Independent" },
  { value: "staff", label: "Salon professional" },
  { value: "owner", label: "Salon owner" },
];

/** Returns the value only when the API knows it, so a broken link shows everyone. */
export const toProviderType = (value: string | null) =>
  PROVIDER_TYPES.some((type) => type.value === value) ? value || "" : "";

export default function ProviderTypeFilter({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Type of professional">
      {PROVIDER_TYPES.map((type) => {
        const active = type.value === value;
        return (
          <button
            key={type.value || "all"}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(type.value)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              active
                ? "bg-[#D99722] text-white border-[#D99722]"
                : "bg-card text-foreground border-border hover:border-[#D99722]/50"
            }`}
          >
            {type.label}
          </button>
        );
      })}
    </div>
  );
}
