"use client";

import { ArrowRight, Loader2 } from "lucide-react";

export const stepFieldClass =
  "w-full bg-accent/50 border border-border rounded-xl px-4 py-3 text-sm text-foreground outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary";
export const stepLabelClass = "text-xs font-semibold text-foreground block";

interface StepActionsProps {
  isSaving?: boolean;
  label?: string;
  disabled?: boolean;
  /** Leave out inside a form: the button then submits it. */
  onClick?: () => void;
  secondaryLabel?: string;
  onSecondary?: () => void;
}

export function StepActions({
  isSaving = false,
  label = "Save and continue",
  disabled = false,
  onClick,
  secondaryLabel,
  onSecondary,
}: StepActionsProps) {
  return (
    <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-border">
      <button
        type={onClick ? "button" : "submit"}
        onClick={onClick}
        disabled={isSaving || disabled}
        className="px-6 py-2.5 rounded-xl bg-[#D99722] hover:bg-[#C2841B] text-white text-sm font-semibold transition-colors cursor-pointer inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
        {label}
        {!isSaving && <ArrowRight className="w-4 h-4" />}
      </button>
      {secondaryLabel && onSecondary && (
        <button
          type="button"
          onClick={onSecondary}
          className="px-4 py-2.5 rounded-xl text-sm font-medium text-muted-foreground hover:text-foreground cursor-pointer"
        >
          {secondaryLabel}
        </button>
      )}
    </div>
  );
}
