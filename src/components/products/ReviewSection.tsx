"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { formatDate } from "@/lib/utils";
import { Button } from "@/components/ui";

export interface ReviewItem {
  _id: string;
  name: string;
  rating: number;
  title?: string;
  comment: string;
  createdAt: string;
}

export function ReviewSection({
  productId,
  reviews,
  average,
  count,
  canReview,
}: {
  productId: string;
  reviews: ReviewItem[];
  average: number;
  count: number;
  canReview: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, name, rating, title, comment }),
      });
      const json = (await res.json()) as { ok: boolean; data?: { message: string }; error?: string };
      if (!json.ok) throw new Error(json.error ?? "Could not submit review.");
      toast.success(json.data?.message ?? "Thanks! Your review is pending approval.");
      setOpen(false);
      setComment("");
      setTitle("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not submit review.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section id="reviews" className="border-t border-line py-14">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl">Customer Reviews</h2>
          <div className="mt-2 flex items-center gap-2">
            <span className="flex gap-0.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Star key={i} size={13} className={i < Math.round(average) ? "fill-brown text-brown" : "text-line"} />
              ))}
            </span>
            <span className="text-[12px] text-muted">
              {count ? `${average.toFixed(1)} · ${count} review${count === 1 ? "" : "s"}` : "No reviews yet"}
            </span>
          </div>
        </div>
        {canReview ? (
          <Button variant="outline" size="sm" onClick={() => setOpen((v) => !v)}>
            {open ? "Cancel" : "Write a review"}
          </Button>
        ) : (
          <p className="max-w-xs text-[11.5px] text-muted">
            Only customers who purchased this item can leave a review.
          </p>
        )}
      </div>

      {open ? (
        <form onSubmit={submit} className="mt-6 grid gap-3 border border-line bg-white/50 p-5">
          <div className="flex items-center gap-1">
            {Array.from({ length: 5 }).map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setRating(i + 1)}
                aria-label={`${i + 1} star${i ? "s" : ""}`}
                className="p-0.5"
              >
                <Star size={18} className={i < rating ? "fill-brown text-brown" : "text-line"} />
              </button>
            ))}
          </div>
          <input
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            aria-label="Your name"
            className="border border-line bg-white px-3 py-2 text-sm outline-none focus:border-brown"
          />
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Review title (optional)"
            aria-label="Review title"
            className="border border-line bg-white px-3 py-2 text-sm outline-none focus:border-brown"
          />
          <textarea
            required
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={4}
            placeholder="How is the fit and fabric?"
            aria-label="Your review"
            className="border border-line bg-white px-3 py-2 text-sm outline-none focus:border-brown"
          />
          <Button type="submit" size="sm" disabled={loading} className="justify-self-start">
            {loading ? "Submitting…" : "Submit review"}
          </Button>
        </form>
      ) : null}

      <div className="mt-8 space-y-5">
        {reviews.length ? (
          reviews.map((review) => (
            <article key={review._id} className="border-b border-line/70 pb-5">
              <div className="flex items-center gap-2">
                <span className="flex gap-0.5">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} size={11} className={i < review.rating ? "fill-brown text-brown" : "text-line"} />
                  ))}
                </span>
                <span className="text-[12px] font-medium">{review.name}</span>
                <span className="text-[11px] text-muted">· {formatDate(review.createdAt)}</span>
              </div>
              {review.title ? <h3 className="mt-2 text-[13px] font-medium">{review.title}</h3> : null}
              <p className="mt-1 text-[13px] leading-relaxed text-ink-soft">{review.comment}</p>
            </article>
          ))
        ) : (
          <p className="text-sm text-muted">Be the first to review this product.</p>
        )}
      </div>
    </section>
  );
}
