"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import {
  Star,
  CheckCircle2,
  MessageSquare,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Plus,
  X,
  Loader2,
} from "lucide-react";
import { useGetMyReviewsQuery } from "@/features/review/reviewApi";
import { ListSkeleton } from "@/components/ui/skeleton";
import ChairImage from "@/components/shared/ChairImage";
import { getToken } from "@/utils/storage";
import { toast } from "sonner";

export default function CustomerReviewsPage() {
  const [currentPage, setCurrentPage] = useState(1);
  const { data: reviewsResponse, isLoading, refetch } = useGetMyReviewsQuery({
    page: currentPage,
    limit: 10,
  });

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [appointments, setAppointments] = useState<any[]>([]);
  const [entityType, setEntityType] = useState<"user" | "salon">("user");
  const [selectedEntity, setSelectedEntity] = useState("");
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isModalOpen) return;
    const loadBookings = async () => {
      try {
        const token = getToken();
        const res = await fetch("/api/v1/appointments/me?limit=50", {
          headers: { Authorization: `Bearer ${token}` },
        });
        const json = await res.json();
        if (res.ok && Array.isArray(json?.data)) {
          setAppointments(json.data);
          const first = json.data[0];
          if (first?.professional?._id) {
            setSelectedEntity(first.professional._id);
          }
        }
      } catch {
        // ignore
      }
    };
    loadBookings();
  }, [isModalOpen]);

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEntity) {
      toast.error("Please select a professional or salon to review");
      return;
    }
    setSubmitting(true);
    try {
      const token = getToken();
      const res = await fetch("/api/v1/reviews/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          entityType,
          entity: selectedEntity,
          rating: Number(rating),
          comment: comment.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast.error(json?.message || "Failed to submit review");
        return;
      }
      toast.success("Review submitted successfully!");
      setIsModalOpen(false);
      setComment("");
      setRating(5);
      refetch();
    } catch {
      toast.error("Failed to submit review");
    } finally {
      setSubmitting(false);
    }
  };

  const reviewsList: any[] = Array.isArray(reviewsResponse?.data?.data)
    ? reviewsResponse.data.data
    : Array.isArray(reviewsResponse?.data?.reviews)
    ? reviewsResponse.data.reviews
    : Array.isArray(reviewsResponse?.data)
    ? reviewsResponse.data
    : Array.isArray(reviewsResponse)
    ? reviewsResponse
    : [];

  const pagination =
    reviewsResponse?.pagination ||
    reviewsResponse?.data?.pagination ||
    reviewsResponse?.meta ||
    null;

  const totalReviews =
    typeof pagination?.total === "number"
      ? pagination.total
      : reviewsList.length;

  const totalPages =
    typeof pagination?.totalPages === "number"
      ? pagination.totalPages
      : typeof pagination?.pages === "number"
      ? pagination.pages
      : 1;

  return (
    <div className="space-y-6 pb-16 font-sans text-foreground">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-extrabold text-3xl sm:text-4xl text-foreground tracking-tight">
            My Reviews
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground font-normal tracking-wide">
            Manage and view all the feedback you have submitted for your appointments
          </p>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#D99722] hover:bg-[#C2841B] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Write a Review
        </button>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4">
          <form
            onSubmit={handleSubmitReview}
            className="bg-card border border-border rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Write a Review</h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-muted"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Review For
              </label>
              <select
                value={entityType}
                onChange={(e) => {
                  const nextType = e.target.value as "user" | "salon";
                  setEntityType(nextType);
                  const first = appointments[0];
                  setSelectedEntity(
                    nextType === "user"
                      ? first?.professional?._id || ""
                      : first?.salon?._id || "",
                  );
                }}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
              >
                <option value="user">Professional</option>
                <option value="salon">Salon</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Select From Your Appointments
              </label>
              <select
                value={selectedEntity}
                onChange={(e) => setSelectedEntity(e.target.value)}
                required
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
              >
                <option value="">-- Select --</option>
                {appointments.map((apt) => {
                  const id =
                    entityType === "user"
                      ? apt.professional?._id
                      : apt.salon?._id;
                  const label =
                    entityType === "user"
                      ? `${apt.professional?.firstName || "Specialist"} ${apt.professional?.lastName || ""}`
                      : apt.salon?.name || "Salon";
                  if (!id) return null;
                  return (
                    <option key={`${apt._id}-${id}`} value={id}>
                      {label} ({new Date(apt.startsAt).toLocaleDateString()})
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Rating (1 - 5)
              </label>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    {n} Star{n > 1 ? "s" : ""}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-muted-foreground">
                Comment
              </label>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your experience..."
                className="w-full rounded-lg border bg-background px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="px-4 py-2 rounded-lg border text-xs font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#D99722] text-white text-xs font-bold disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                Submit Review
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Reviews Stacked List */}
      <div className="space-y-4 pt-2">
        {isLoading ? (
          <div className="bg-card border border-border rounded-2xl p-4">
            <ListSkeleton count={3} />
          </div>
        ) : reviewsList.length === 0 ? (
          <div className="bg-card border border-border/70 rounded-2xl p-12 text-center space-y-3 shadow-xs">
            <div className="w-12 h-12 rounded-full bg-[#D99722]/10 text-[#D99722] flex items-center justify-center mx-auto">
              <MessageSquare className="w-6 h-6" />
            </div>
            <h3 className="text-lg font-bold text-foreground">
              No Reviews Written Yet
            </h3>
            <p className="text-xs sm:text-sm text-muted-foreground max-w-sm mx-auto">
              When you complete appointments with beauty and grooming specialists, your ratings and feedback will be collected here.
            </p>
            <div className="pt-2">
              <Link
                href="/customer/bookings?tab=past"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#D99722] hover:bg-[#C2841B] text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
              >
                <span>View Past Bookings</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {reviewsList.map((review: any, idx: number) => {
              const pro = review.professional || {};
              const salon = review.salon || {};
              const entity = review.entity || {};
              const recipientUser = pro.user || review.recipient || {};

              const proFirstName =
                pro.firstName || recipientUser.firstName || "";
              const proLastName =
                pro.lastName || recipientUser.lastName || "";
              const specialistName =
                `${proFirstName} ${proLastName}`.trim() ||
                pro.name ||
                recipientUser.name ||
                salon.name ||
                entity.name ||
                "Specialist";

              const salonName =
                salon.name ||
                pro.salon?.name ||
                entity.salonName ||
                "";

              let serviceName =
                (typeof review.service === "string"
                  ? review.service
                  : review.service?.name) ||
                review.serviceName ||
                entity.name ||
                "Beauty & Grooming Service";

              const numericRating = Math.min(
                5,
                Math.max(1, Math.round(Number(review.rating) || 5))
              );

              const dateStr = review.createdAt
                ? new Date(review.createdAt).toLocaleDateString("en-US", {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })
                : "";

              const avatarUrl =
                pro.image ||
                pro.user?.image ||
                salon.logo ||
                salon.image ||
                entity.image ||
                "";

              return (
                <div
                  key={review._id || `rev-${idx}`}
                  className="bg-card border border-border/70 rounded-2xl p-5 sm:p-6 space-y-3.5 shadow-2xs hover:border-[#D99722]/50 transition-colors"
                >
                  {/* Header: Specialist info & Rating & Date */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                      {/* Thumbnail */}
                      <div className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-xl overflow-hidden bg-accent shrink-0 border border-border flex items-center justify-center">
                        <ChairImage
                          src={avatarUrl}
                          alt={specialistName}
                          size="md"
                          className="object-cover"
                        />
                      </div>

                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-bold text-sm sm:text-base text-foreground">
                            {specialistName}
                          </h3>
                          {salonName && (
                            <span className="text-[10px] font-semibold bg-accent px-2 py-0.5 rounded-md text-muted-foreground truncate max-w-[140px]">
                              {salonName}
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 text-[10px] font-bold rounded-full uppercase tracking-wider">
                            <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                            VERIFIED
                          </span>
                        </div>

                        {/* Stars */}
                        <div className="flex items-center gap-1 text-amber-500">
                          {[...Array(numericRating)].map((_, i) => (
                            <Star
                              key={i}
                              className="w-3.5 h-3.5 fill-amber-500 text-amber-500"
                            />
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Right Side: Date & Service */}
                    <div className="text-right shrink-0">
                      {dateStr && (
                        <span className="text-xs text-muted-foreground block font-normal">
                          {dateStr}
                        </span>
                      )}
                      <span className="text-xs font-semibold text-[#D99722] block mt-0.5 truncate max-w-[150px] sm:max-w-[220px]">
                        {serviceName}
                      </span>
                    </div>
                  </div>

                  {/* Review Comment Text */}
                  {review.comment && (
                    <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed pt-1 border-t border-border/40">
                      {review.comment}
                    </p>
                  )}
                </div>
              );
            })}

            {/* Pagination Controls (when paginated) */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-4 border-t border-border/60 text-xs">
                <span className="text-muted-foreground">
                  Page {currentPage} of {totalPages} ({totalReviews} total)
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage <= 1}
                    className="p-2 rounded-lg border border-border bg-card hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage >= totalPages}
                    className="p-2 rounded-lg border border-border bg-card hover:bg-accent disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
