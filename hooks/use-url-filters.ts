"use client";

import { useCallback } from "react";
import { usePathname, useRouter } from "next/navigation";

type Changes = Record<string, string | number | null | undefined>;

/** Changes some query parameters and keeps the others; an empty value removes the parameter. */
export function useUrlFilters() {
  const router = useRouter();
  const pathname = usePathname();

  return useCallback(
    (changes: Changes) => {
      const params = new URLSearchParams(window.location.search);
      // Any new filter starts again at the first page.
      if (!("page" in changes)) params.delete("page");
      Object.entries(changes).forEach(([key, value]) => {
        if (value === undefined || value === null || value === "") params.delete(key);
        else params.set(key, String(value));
      });
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [router, pathname]
  );
}
