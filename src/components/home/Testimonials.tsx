import SplitHeading from "@/components/motion/SplitHeading";
import ReviewCarousel from "@/components/home/ReviewCarousel";
import { testimonials } from "@/config/home";

// "What Our Customers Really Say" (homepage design): one large portrait
// with the quote beside it, the previous customer small on the left and
// the next three under the quote. It moves on every 5 seconds.
export default function Testimonials() {
  return (
    <section aria-labelledby="reviews-title">
      <div className="mx-auto max-w-site px-4 md:px-8">
        <SplitHeading
          as="h2"
          id="reviews-title"
          className="text-center text-[34px]/[1.15] font-light text-navy sm:text-[48px]/[56px]"
        >
          {testimonials.title[0]}
          <br />
          {testimonials.title[1]} <span className="font-semibold">{testimonials.title[2]}</span>
        </SplitHeading>
        <ReviewCarousel items={testimonials.items} />
      </div>
    </section>
  );
}
