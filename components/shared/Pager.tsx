"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

interface PagerProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

export default function Pager({ page, totalPages, onChange }: PagerProps) {
  if (totalPages <= 1) return null;
  const button =
    "flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold border border-border bg-card hover:bg-accent text-foreground disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer";

  return (
    <nav aria-label="Pages" className="flex items-center justify-center gap-3 pt-4">
      <button type="button" className={button} disabled={page <= 1} onClick={() => onChange(page - 1)}>
        <ChevronLeft className="w-4 h-4" /> Previous
      </button>
      <span className="text-xs text-muted-foreground">
        Page <span className="font-bold text-foreground">{page}</span> of {totalPages}
      </span>
      <button type="button" className={button} disabled={page >= totalPages} onClick={() => onChange(page + 1)}>
        Next <ChevronRight className="w-4 h-4" />
      </button>
    </nav>
  );
}
