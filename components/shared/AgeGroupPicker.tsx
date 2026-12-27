"use client";

import { Loader2 } from "lucide-react";
import { useGetAgeGroupsQuery } from "@/features/ageGroup/ageGroupApi";

export interface AgeGroup {
  _id: string;
  key: string;
  label: string;
  ageRange?: string;
  description?: string;
  image?: string;
  sortOrder?: number;
}

/** Active age groups as managed by the admin. */
export function useAgeGroups() {
  const { data, isLoading, isError } = useGetAgeGroupsQuery(undefined);
  const ageGroups: AgeGroup[] = Array.isArray(data?.data) ? data.data : [];
  return { ageGroups, isLoading, isError };
}

interface AgeGroupPickerProps {
  value: string[];
  onChange: (keys: string[]) => void;
  /** Single choice (e.g. a customer's own age group); clicking the active one clears it. */
  single?: boolean;
  /** Adds a leading chip that clears the selection. */
  allLabel?: string;
}

export default function AgeGroupPicker({ value, onChange, single = false, allLabel }: AgeGroupPickerProps) {
  const { ageGroups, isLoading, isError } = useAgeGroups();

  if (isLoading) {
    return (
      <p className="flex items-center gap-2 text-xs text-muted-foreground py-1.5">
        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading age groups...
      </p>
    );
  }
  if (isError || ageGroups.length === 0) {
    return (
      <p className="text-xs text-muted-foreground py-1.5">
        {isError ? "Age groups could not be loaded right now." : "No age groups are available yet."}
      </p>
    );
  }

  const chip = (active: boolean) =>
    `px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
      active
        ? "bg-[#D99722] text-white border-[#D99722]"
        : "bg-card text-foreground border-border hover:border-[#D99722]/50"
    }`;

  return (
    <div className="flex flex-wrap gap-2">
      {allLabel && (
        <button type="button" aria-pressed={value.length === 0} onClick={() => onChange([])} className={chip(value.length === 0)}>
          {allLabel}
        </button>
      )}
      {ageGroups.map((group) => {
        const active = value.includes(group.key);
        return (
          <button
            key={group.key}
            type="button"
            aria-pressed={active}
            title={group.description || undefined}
            onClick={() => {
              if (active) onChange(value.filter((key) => key !== group.key));
              else onChange(single ? [group.key] : [...value, group.key]);
            }}
            className={chip(active)}
          >
            {group.label}
            {group.ageRange ? <span className="opacity-70 font-normal"> · {group.ageRange}</span> : null}
          </button>
        );
      })}
    </div>
  );
}
