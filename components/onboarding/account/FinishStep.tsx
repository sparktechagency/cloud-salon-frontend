"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, LucideIcon } from "lucide-react";

export interface NextAction {
  title: string;
  description: string;
  href: string;
  icon: LucideIcon;
  done?: boolean;
}

export default function FinishStep({
  title,
  description,
  actions,
  homeHref,
}: {
  title: string;
  description: string;
  actions: NextAction[];
  homeHref: string;
}) {
  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <CheckCircle2 className="w-10 h-10 text-emerald-500" />
        <h2 className="text-xl font-bold text-foreground">{title}</h2>
        <p className="text-sm text-muted-foreground leading-relaxed">{description}</p>
      </div>
      {actions.length > 0 && (
        <ul className="space-y-3">
          {actions.map((action) => {
            const Icon = action.icon;
            return (
              <li key={action.href}>
                <Link
                  href={action.href}
                  className="p-4 rounded-xl border border-border bg-card hover:border-[#D99722]/60 flex items-center gap-3 transition-colors"
                >
                  <span className="w-10 h-10 rounded-xl bg-[#D99722]/10 text-[#D99722] flex items-center justify-center shrink-0">
                    <Icon className="w-5 h-5" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-semibold text-foreground">{action.title}</span>
                    <span className="block text-xs text-muted-foreground">{action.description}</span>
                  </span>
                  {action.done ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
                  ) : (
                    <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      <Link
        href={homeHref}
        className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#D99722] hover:bg-[#C2841B] text-white text-sm font-semibold transition-colors"
      >
        Go to dashboard <ArrowRight className="w-4 h-4" />
      </Link>
    </div>
  );
}
