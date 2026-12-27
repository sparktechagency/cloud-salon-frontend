import Link from "next/link";
import { Building2, MapPin, Star } from "lucide-react";
import ChairImage from "@/components/shared/ChairImage";

const usable = (url: unknown): url is string =>
  typeof url === "string" && url.trim().length > 0 && !url.includes("example.com");

/** One row of GET /salons. */
export default function SalonCard({ salon }: { salon: any }) {
  const href = `/salons/${salon._id}`;
  const cover = [...(salon.photos || []), salon.logo].find(usable) || "";
  const type = salon.subCategory?.name || salon.category?.name || salon.businessType || "";
  const area =
    salon.approximateAddress || [salon.address?.city, salon.address?.state].filter(Boolean).join(", ");
  const location = [area, salon.distanceMiles != null ? `${salon.distanceMiles} mi away` : ""]
    .filter(Boolean)
    .join(" • ");
  const reviews = Number(salon.totalReviews) || 0;

  return (
    <article className="bg-card rounded-2xl overflow-hidden border border-border/70 shadow-xs hover:shadow-xl transition-all duration-300 group flex flex-col justify-between text-card-foreground hover:-translate-y-1">
      <div className="relative h-48 overflow-hidden bg-muted">
        <Link href={href} className="block w-full h-full">
          <ChairImage
            src={cover}
            alt={salon.name}
            size="lg"
            iconType="scissors"
            label="Salon"
            showLabel
            className="group-hover:scale-105 transition-transform duration-500"
          />
        </Link>
        {type && (
          <span className="absolute top-3 left-3 z-10 pointer-events-none bg-black/70 backdrop-blur-md text-white border border-white/20 text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1">
            <Building2 className="w-3 h-3 text-[#D99722]" /> {type}
          </span>
        )}
      </div>

      <div className="p-4 space-y-3.5 flex-1 flex flex-col justify-between">
        <div className="flex items-start gap-3">
          <Link href={href} className="shrink-0 block mt-0.5">
            <div className="w-12 h-12 rounded-xl border-2 border-[#D99722]/60 overflow-hidden bg-muted">
              <ChairImage src={usable(salon.logo) ? salon.logo : ""} alt={salon.name} size="sm" iconType="scissors" />
            </div>
          </Link>
          <div className="flex-1 min-w-0 space-y-1">
            <Link
              href={href}
              className="text-base font-bold text-foreground hover:text-[#D99722] transition-colors block truncate"
            >
              {salon.name}
            </Link>
            {location && (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <MapPin className="w-3.5 h-3.5 text-[#D99722] shrink-0" />
                <span className="truncate">{location}</span>
              </p>
            )}
            <p className="flex items-center gap-1 text-xs text-muted-foreground">
              <Star className="w-3.5 h-3.5 fill-[#D99722] text-[#D99722] shrink-0" />
              {reviews > 0 ? `${Number(salon.avgRating || 0).toFixed(1)} (${reviews})` : "No reviews yet"}
            </p>
          </div>
        </div>
        <Link
          href={href}
          className="w-full text-center py-2.5 bg-[#D99722] hover:bg-[#C2841B] text-white text-xs font-bold rounded-xl transition-colors block"
        >
          Explore salon &amp; team
        </Link>
      </div>
    </article>
  );
}
