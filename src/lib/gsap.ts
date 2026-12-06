// Single place where GSAP and its plugins are registered.
// Always import from "@/lib/gsap" in components, never straight from "gsap",
// so plugins are registered exactly once.
import gsap from "gsap";
import { Flip } from "gsap/Flip";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

if (typeof window !== "undefined") {
  gsap.registerPlugin(Flip, ScrollTrigger, SplitText, useGSAP);
}

export { gsap, Flip, ScrollTrigger, SplitText, useGSAP };
