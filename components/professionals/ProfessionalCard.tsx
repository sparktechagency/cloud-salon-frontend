import Link from "next/link";
import { BadgeCheck, Building2, MapPin, Star, User } from "lucide-react";
import ChairImage from "@/components/shared/ChairImage";

const usable = (url: unknown): url is string =>
  typeof url === "string" && url.trim().length > 0 && !url.includes("example.com");

/** One row of GET /professionals/active. */
export default function ProfessionalCard({ item }: { item: any }) {
  const pro = item.professional || {};
  const roleRef = pro.roleRef || {};
  const salon = item.salon || null;
  const isIndependent = item.professionalType === "independent";

  const proId = pro._id || item._id;
  const profileHref = `/professionals/${proId}`;
  const name = `${pro.firstName || ""} ${pro.lastName || ""}`.trim() || "Professional";

  const ownPhotos = (roleRef.photos || []).filter(usable);
  const salonPhotos = [...(salon?.photos || []), salon?.logo].filter(usable);
  const cover = (isIndependent ? [...ownPhotos, ...salonPhotos] : [...salonPhotos, ...ownPhotos])[0] || "";

  const place = [salon?.address, pro.address].find((address) => address?.city);
  const location = place ? [place.city, place.state].filter(Boolean).join(", ") : "";

  const price = Number(roleRef.startingPriceInUSD) || 0;
  const reviews = Number(roleRef.totalReviews) || 0;

  return (
    <article className="bg-card rounded-2xl overflow-hidden border border-border/80 shadow-xs hover:shadow-xl hover:border-[#D99722]/40 transition-all duration-300 group flex flex-col justify-between text-card-foreground hover:-translate-y-1">
      <div className="relative h-48 overflow-hidden bg-muted">
        <Link href={profileHref} className="block w-full h-full">
          <ChairImage
            src={cover}
            alt={name}
            iconType="scissors"
            className="group-hover:scale-105 transition-transform duration-500"
          />
          <div className="absolute inset-0 z-[2] bg-gradient-to-t from-black/60 via-transparent to-black/30" />
        </Link>
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2 pointer-events-none z-10">
          {item.providerTypeLabel ? (
            <span className="bg-black/70 backdrop-blur-md text-white border border-white/20 text-[10px] font-bold px-2.5 py-1 rounded-full">
              {item.providerTypeLabel}
            </span>
          ) : (
            <span />
          )}
          <span className="flex items-center gap-1 bg-black/70 backdrop-blur-md text-white border border-white/20 text-[10px] font-bold px-2 py-1 rounded-full shrink-0">
            <Star className="w-3 h-3 fill-[#D99722] text-[#D99722]" />
            {reviews > 0 ? `${Number(roleRef.avgRating || 0).toFixed(1)} (${reviews})` : "New"}
          </span>
        </div>
      </div>

      <div className="p-4 space-y-4 flex-1 flex flex-col justify-between">
        <div className="space-y-3">
          <div className="flex items-start gap-3">
            <Link href={profileHref} className="shrink-0 block mt-0.5">
              <div className="w-12 h-12 rounded-xl border-2 border-[#D99722]/60 overflow-hidden bg-muted">
                <ChairImage
                  src={pro.image}
                  alt={name}
                  size="sm"
                  fallbackIcon={<User className="w-4 h-4 text-[#D99722]" />}
                />
              </div>
            </Link>
            <div className="flex-1 min-w-0 space-y-1">
              <Link
                href={profileHref}
                className="flex items-center gap-1.5 text-base font-bold text-foreground hover:text-[#D99722] transition-colors"
              >
                <span className="truncate">{name}</span>
                {roleRef.isVerified && (
                  <BadgeCheck className="w-4 h-4 text-[#D99722] shrink-0" aria-label="Verified" />
                )}
              </Link>
              {roleRef.title && <p className="text-xs text-muted-foreground truncate">{roleRef.title}</p>}
              {salon?.name && (
                <Link
                  href={`/salons/${salon._id}`}
                  className="flex items-center gap-1.5 text-xs text-[#D99722] hover:underline font-semibold"
                >
                  <Building2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{isIndependent ? `Rents space at ${salon.name}` : salon.name}</span>
                </Link>
              )}
              {location && (
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">{location}</span>
                </p>
              )}
            </div>
          </div>
          {price > 0 && (
            <div className="flex items-center justify-between text-xs px-3 py-2 rounded-xl bg-accent/40 border border-border/50">
              <span className="text-muted-foreground font-medium">Starting from</span>
              <span className="text-sm font-extrabold text-[#D99722]">${price}</span>
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-border/60 flex items-center gap-2.5">
          <Link
            href={profileHref}
            className="flex-1 text-center py-2.5 bg-accent hover:bg-accent/80 text-foreground text-xs font-bold rounded-xl border border-border transition-colors"
          >
            View Profile
          </Link>
          <Link
            href={`/book/1?proId=${proId}`}
            className="flex-1 text-center py-2.5 bg-[#D99722] hover:bg-[#C2841B] text-white text-xs font-bold rounded-xl transition-colors"
          >
            Book Now
          </Link>
        </div>
      </div>
    </article>
  );
}
