"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { Star, Check, X, MessageSquare, Clock, Loader2 } from "lucide-react";
import { authFetch } from "@/lib/api";
import { cn, formatCurrency } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/notifications/toast-system";

interface Review {
  id: string;
  productId: string;
  productName: string;
  productImage?: string | null;
  rating: number;
  comment: string;
  customerName: string;
  customerEmail?: string;
  isVerified: boolean;
  isApproved: boolean;
  createdAt: string;
}

type TabId = "pending" | "approved" | "rejected";

export default function ReviewsPage() {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<TabId>("pending");
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchReviews = () => {
    setLoading(true);
    authFetch("/reviews/pending")
      .then((data: unknown) => {
        const res = data as { reviews?: Review[] };
        setReviews(res.reviews ?? []);
      })
      .catch(() => setReviews([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  async function approveReview(id: string) {
    setActionLoading(id);
    try {
      await authFetch(`/reviews/${id}/approve`, { method: "POST" });
      toast.success("Review approved");
      fetchReviews();
    } catch {
      toast.error("Failed to approve review");
    } finally {
      setActionLoading(null);
    }
  }

  async function rejectReview(id: string) {
    setActionLoading(id);
    try {
      await authFetch(`/reviews/${id}`, { method: "DELETE" });
      toast.success("Review rejected");
      fetchReviews();
    } catch {
      toast.error("Failed to reject review");
    } finally {
      setActionLoading(null);
    }
  }

  const tabs: { id: TabId; label: string; count?: number }[] = [
    { id: "pending", label: "Pending", count: reviews.length },
    { id: "approved", label: "Approved", count: 0 },
    { id: "rejected", label: "Rejected", count: 0 },
  ];

  return (
    <div className="space-y-6 pb-16 lg:pb-0">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-zinc-900">Reviews</h1>
        <p className="mt-1 text-sm text-zinc-500">Manage product reviews from your customers</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-zinc-200">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              "border-b-2 px-4 py-2.5 text-sm font-medium transition-colors",
              activeTab === tab.id
                ? "border-zinc-900 text-zinc-900"
                : "border-transparent text-zinc-500 hover:text-zinc-700"
            )}
          >
            {tab.label}
            {tab.count !== undefined && tab.count > 0 && (
              <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
                {tab.count}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-6 w-6 animate-spin text-zinc-400" />
        </div>
      ) : reviews.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-zinc-100">
            <MessageSquare className="h-7 w-7 text-zinc-400" />
          </div>
          <h3 className="font-semibold text-zinc-900">No pending reviews</h3>
          <p className="mt-1 text-sm text-zinc-500">All caught up! Check back later for new reviews.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => (
            <div
              key={review.id}
              className="rounded-xl border border-zinc-200 bg-white p-5"
            >
              <div className="flex flex-col gap-4 sm:flex-row">
                {/* Product Image */}
                <div className="shrink-0">
                  <div className="relative h-20 w-20 overflow-hidden rounded-lg bg-zinc-100">
                    {review.productImage ? (
                      <Image
                        src={review.productImage}
                        alt={review.productName}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <Star className="h-8 w-8 text-zinc-300" />
                      </div>
                    )}
                  </div>
                </div>

                {/* Review Content */}
                <div className="flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-zinc-900">{review.productName}</p>
                      <div className="mt-1 flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={cn(
                              "h-4 w-4",
                              s <= review.rating
                                ? "fill-amber-400 text-amber-400"
                                : "fill-zinc-200 text-zinc-200"
                            )}
                          />
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-zinc-400">
                      <Clock className="h-3 w-3" />
                      {new Date(review.createdAt).toLocaleDateString()}
                    </div>
                  </div>

                  <div className="mt-3">
                    <div className="flex items-center gap-2">
                      <span className="h-6 w-6 shrink-0 rounded-full bg-violet-100 text-center text-[10px] font-bold leading-6 text-violet-600 uppercase">
                        {review.customerName[0]}
                      </span>
                      <div>
                        <p className="text-sm font-medium text-zinc-900">{review.customerName}</p>
                        {review.isVerified && (
                          <span className="text-[10px] font-medium text-emerald-600">Verified purchase</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <p className="mt-3 text-sm text-zinc-600">{review.comment}</p>

                  {/* Actions */}
                  <div className="mt-4 flex gap-2">
                    <Button
                      size="sm"
                      className="gap-1.5 bg-emerald-600 hover:bg-emerald-700"
                      onClick={() => approveReview(review.id)}
                      disabled={actionLoading === review.id}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="gap-1.5 border-red-200 text-red-600 hover:bg-red-50"
                      onClick={() => rejectReview(review.id)}
                      disabled={actionLoading === review.id}
                    >
                      <X className="h-3.5 w-3.5" />
                      Reject
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}