"use client";

import { useSearchParams } from "next/navigation";
import EnquiryForm from "@/components/content/EnquiryForm";
import { ENQUIRY_TOPICS, type EnquiryTopic } from "@/lib/store/types";

// The contact form, with its topic and product taken from the link that led
// here (for example /contact?topic=trade&product=metal-fasteners)
export default function ContactForm() {
  const params = useSearchParams();
  const raw = params.get("topic");
  const topic: EnquiryTopic = (ENQUIRY_TOPICS as readonly string[]).includes(raw ?? "") ? (raw as EnquiryTopic) : "general";
  const product = params.get("product")?.replace(/-/g, " ").slice(0, 120);
  const industry = params.get("industry")?.replace(/-and-/g, " & ").replace(/-/g, " ");
  return (
    <EnquiryForm
      key={`${topic}-${product}`}
      chooseTopic
      topic={topic}
      product={product ?? (topic === "quote" || topic === "trade" ? "" : undefined)}
      messagePlaceholder={
        industry
          ? `Tell us about your ${industry} products and what you need.`
          : "What do you need, in what quantity and by when?"
      }
    />
  );
}
