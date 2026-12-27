"use client";

import { useGetAllCategoryQuery } from "@/features/category/category";

/** Salon types as managed by the admin. Hidden while there are none. */
export default function SalonCategoryFilter({ value, onChange }: { value: string; onChange: (id: string) => void }) {
  const { data } = useGetAllCategoryQuery({ entityType: "salon" });
  const categories = (Array.isArray(data?.data) ? data.data : []).filter((c: any) => !c.parentCategory);
  if (categories.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Salon type">
      {[{ _id: "", name: "All salons" }, ...categories].map((category: any) => {
        const active = category._id === value;
        return (
          <button
            key={category._id || "all"}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(category._id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
              active
                ? "bg-[#D99722] text-white border-[#D99722]"
                : "bg-card text-foreground border-border hover:border-[#D99722]/50"
            }`}
          >
            {category.name}
          </button>
        );
      })}
    </div>
  );
}
