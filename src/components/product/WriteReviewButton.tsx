"use client";

import { useState, type FormEvent } from "react";
import Button from "@/components/ui/Button";
import Dialog from "@/components/ui/Dialog";
import Icon from "@/components/ui/Icon";
import { Field, Input, Textarea } from "@/components/ui/Field";
import { useSubmitReview } from "@/hooks/useShop";
import { ApiRequestError } from "@/lib/api/client";

// "Write a review" and its form. Reviews go to moderation (POST
// /api/products/:slug/reviews) and are only published once A&N has matched
// them to an order, so nothing appears in the list straight away.
export default function WriteReviewButton({ slug, productName }: { slug: string; productName: string }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [done, setDone] = useState<string | null>(null);
  const review = useSubmitReview(slug);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = (name: string) => String(form.get(name) ?? "").trim();
    const next: Record<string, string | undefined> = {};
    if (!rating) next.rating = "Choose a rating";
    if (text("title").length < 3) next.title = "Add a short title";
    if (text("body").length < 20) next.body = "Tell other buyers a little more (20 characters or more)";
    if (text("name").length < 2) next.name = "Enter your name";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text("email"))) next.email = "Enter a valid email address";
    setErrors(next);
    if (Object.values(next).some(Boolean)) return;

    review.mutate(
      {
        rating,
        title: text("title"),
        body: text("body"),
        name: text("name"),
        email: text("email"),
        website: text("website") || undefined,
      },
      {
        onSuccess: (res) => setDone(res.message ?? "Thanks. We'll publish your review once we've checked it."),
        onError: (error) => {
          if (error instanceof ApiRequestError && error.fields) {
            setErrors(Object.fromEntries(Object.entries(error.fields).map(([k, v]) => [k, v?.[0]])));
          }
        },
      },
    );
  };

  const close = () => {
    setOpen(false);
    setDone(null);
    setRating(0);
    setErrors({});
    review.reset();
  };

  return (
    <>
      <Button variant="outline" size="md" onClick={() => setOpen(true)}>
        Write a review
      </Button>
      <Dialog
        open={open}
        onClose={close}
        title={done ? "Review received" : "Write a review"}
        description={done ? undefined : productName}
      >
        {done ? (
          <div>
            <p className="text-sm/6 text-gray-700">{done}</p>
            <Button className="mt-6" size="md" onClick={close}>
              Done
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate className="grid gap-4">
            <fieldset>
              <legend className="mb-2 text-[13px] font-medium text-black">Your rating</legend>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((n) => (
                  <label key={n} className="cursor-pointer text-navy">
                    <input
                      type="radio"
                      name="rating"
                      value={n}
                      checked={rating === n}
                      onChange={() => setRating(n)}
                      className="peer sr-only"
                    />
                    <span className="sr-only">
                      {n} star{n > 1 ? "s" : ""}
                    </span>
                    <span className="grid size-9 place-items-center transition-transform peer-focus-visible:outline-2 peer-focus-visible:outline-blue hover:scale-110">
                      <Icon name={n <= rating ? "star" : "starOutline"} size={26} />
                    </span>
                  </label>
                ))}
              </div>
              {errors.rating && <p className="mt-1.5 text-[13px] text-red-700">{errors.rating}</p>}
            </fieldset>
            <Field label="Title" htmlFor="review-title" error={errors.title}>
              <Input id="review-title" name="title" maxLength={80} aria-invalid={!!errors.title || undefined} />
            </Field>
            <Field label="Your review" htmlFor="review-body" error={errors.body}>
              <Textarea id="review-body" name="body" maxLength={2000} aria-invalid={!!errors.body || undefined} />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Name shown with the review" htmlFor="review-name" error={errors.name}>
                <Input id="review-name" name="name" autoComplete="name" aria-invalid={!!errors.name || undefined} />
              </Field>
              <Field label="Email (not shown)" htmlFor="review-email" error={errors.email} hint="We use it to match your order">
                <Input id="review-email" name="email" type="email" autoComplete="email" aria-invalid={!!errors.email || undefined} />
              </Field>
            </div>
            <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
              <label htmlFor="review-website">Website</label>
              <input id="review-website" name="website" tabIndex={-1} autoComplete="off" />
            </div>
            {review.error && !(review.error instanceof ApiRequestError && review.error.fields) && (
              <p role="alert" className="text-sm text-red-700">
                {review.error.message}
              </p>
            )}
            <div>
              <Button type="submit" size="md" loading={review.isPending}>
                Send review
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </>
  );
}
