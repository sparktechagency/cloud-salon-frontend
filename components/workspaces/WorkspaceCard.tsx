import Link from "next/link";
import { Building2, MapPin, Star } from "lucide-react";
import ChairImage from "@/components/shared/ChairImage";
import { getPlanOffers } from "@/utils/workspacePlans";

export default function WorkspaceCard({ workspace, isMatch = false }: { workspace: any; isMatch?: boolean }) {
  const salon = typeof workspace.salon === "object" ? workspace.salon : null;
  const offers = getPlanOffers(workspace);
  const main = offers.find((o) => o.plan === "daily") || offers[0];
  const place =
    [salon?.address?.city, salon?.address?.country].filter(Boolean).join(", ") || workspace.location || "";
  const suitableFor = (workspace.supportedCategories || []).map((c: any) => c?.name).filter(Boolean);
  const href = `/workspaces/${workspace._id}`;

  return (
    <article className="bg-card border border-border rounded-lg overflow-hidden shadow-xs flex flex-col transition-colors hover:border-[#D99722]/50 group">
      <Link href={href} className="relative block w-full h-52 bg-accent overflow-hidden">
        <ChairImage
          src={workspace.photo || salon?.photos?.[0] || salon?.logo || ""}
          alt={workspace.name}
          fill
          className="object-cover group-hover:scale-105 transition-transform duration-500"
          showLabel
        />
        {isMatch && (
          <span className="absolute top-3 left-3 bg-emerald-600 text-white text-[11px] font-semibold px-3 py-1 rounded-full">
            Fits your services
          </span>
        )}
      </Link>
      <div className="p-5 space-y-3 flex-1 flex flex-col justify-between">
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-2">
            <Link href={href} className="min-w-0">
              <h3 className="font-bold text-lg text-foreground leading-tight hover:text-[#D99722] transition-colors truncate">
                {workspace.name}
              </h3>
            </Link>
            {main && (
              <span className="font-bold text-lg text-[#D99722] shrink-0">
                ${main.rate}
                <span className="text-xs text-muted-foreground font-normal">/{main.unit}</span>
              </span>
            )}
          </div>
          {salon?.name && (
            <p className="flex items-center gap-1 text-xs text-muted-foreground font-medium">
              <Building2 className="w-3 h-3 text-[#D99722] shrink-0" /> <span className="truncate">{salon.name}</span>
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            <span className="capitalize">{(workspace.workspaceType || "chair").replace("_", " ")}</span>
            {" · "}
            {suitableFor.length > 0 ? suitableFor.join(", ") : "Any service"}
          </p>
          {workspace.description && <p className="text-xs text-muted-foreground line-clamp-2">{workspace.description}</p>}
          {offers.length > 1 && (
            <div className="flex flex-wrap gap-1">
              {offers.map((o) => (
                <span key={o.plan} className="px-2 py-0.5 rounded-full bg-accent text-[10px] font-medium text-foreground">
                  {o.label}
                </span>
              ))}
            </div>
          )}
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Star className="w-3.5 h-3.5 text-[#D99722]" />
              {salon?.totalReviews > 0 ? `${Number(salon.avgRating).toFixed(1)} (${salon.totalReviews})` : "No reviews yet"}
            </span>
            {place && (
              <span className="flex items-center gap-1 min-w-0">
                <MapPin className="w-3.5 h-3.5 shrink-0" /> <span className="truncate">{place}</span>
              </span>
            )}
          </div>
        </div>
        <Link
          href={href}
          className="w-full block text-center bg-[#D99722] hover:bg-[#C2841B] text-white py-2.5 rounded-sm font-bold text-xs sm:text-sm transition-colors"
        >
          View and rent
        </Link>
      </div>
    </article>
  );
}
