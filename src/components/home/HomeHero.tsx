import type { CSSProperties } from "react";
import Image from "next/image";
import Button from "@/components/ui/Button";
import Icon from "@/components/ui/Icon";
import HomeHeroMotion from "@/components/home/HomeHeroMotion";
import NewsCarousel from "@/components/home/NewsCarousel";
import { hero, news } from "@/config/home";
import { getHomeHero } from "@/lib/content/service";
import styles from "./HomeHero.module.css";

// Homepage hero from the approved design (Figma 2007:25 + Home Page.png).
//
// At 1280px and up it is the stepped composition: the headline sits in the
// white step cut out of the top of the denim photo, the intro and buttons in
// the step cut out of the bottom left, and the "New" cards ride on the photo
// at the bottom right. Every size there comes from the Figma frame and
// scales with the window height (HomeHero.module.css); the photo takes the
// rest of the screen, so the hero fills exactly one screen. From 768px the
// photo is fixed to the window: as the page scrolls, its frame moves up over
// it and shows its upper part. The headline is larger than in the design;
// headline Light with "That Make" (admin line 2) Bold; intro, buttons and
// card text Regular; trust line Medium (client's choice of weights). Smaller screens stack the same pieces: headline,
// intro, photo, cards.
// The headline and intro come from the admin (Content); the rest from
// config/home.ts.
export default async function HomeHero() {
  const copy = await getHomeHero();
  const rows = [copy.lines.slice(0, -1).join(" "), copy.lines[copy.lines.length - 1]];
  const chars = Math.max(...rows.map((row) => row.length));
  return (
    <HomeHeroMotion className={`relative mx-auto w-full max-w-site px-4 pt-8 pb-10 md:px-6 ${styles.hero}`}>
      <div className="relative flex flex-col xl:flow-root">
        {/* On desktop the headline, the brand ring and the trust badge share
            the top row, so the ring sits centred in the space between them.
            Below 1280px this wrapper has no box of its own. */}
        <div className="contents xl:absolute xl:inset-x-0 xl:top-0 xl:z-20 xl:flex xl:items-start">
          <h1
            id="hero-title"
            style={{ "--chars": chars } as CSSProperties}
            className={`relative z-20 text-[clamp(30px,9vw,76px)]/[1.1] tracking-[-0.035em] text-balance text-navy md:px-6 lg:pr-[248px] lg:text-[min(76px,calc((100vw-320px)/10))]/[1.1] xl:shrink-0 xl:pr-0 ${styles.title}`}
          >
            <span className="sr-only">{copy.lines.join(" ")}</span>
            <HeadlineRows lines={copy.lines} />
          </h1>

          <BrandRing />

          <TrustBadge />
        </div>

        {/* On desktop this is the white step in the bottom left of the photo */}
        <div className={`relative z-20 mt-6 md:px-6 xl:absolute xl:mt-0 ${styles.step}`}>
          <div data-hero-intro>
            <p data-enter className={`max-w-[448px] text-base/[1.65] font-normal text-body sm:text-lg/[27px] ${styles.intro}`}>
              {copy.intro}
            </p>
            <div data-enter className={`mt-8 flex flex-wrap gap-4 ${styles.actions}`}>
              <Button href={hero.primary.href} arrow className={`w-full sm:w-[216px] ${styles.primary}`}>
                {hero.primary.label}
              </Button>
              <Button href={hero.secondary.href} variant="secondary" className={`w-full sm:w-[176px] ${styles.secondary}`}>
                {hero.secondary.label}
              </Button>
            </div>
          </div>
        </div>

        <div data-hero-frame className={`relative mt-10 aspect-[4/3] sm:aspect-[16/9] ${styles.frame}`}>
          <div className={`absolute inset-0 overflow-hidden rounded-[20px] bg-[#1d3557] md:rounded-[28px] ${styles.photo}`}>
            <div data-hero-media className={`absolute inset-x-0 -top-[8%] -bottom-[8%] ${styles.media}`}>
              <Image
                src={hero.image.src}
                alt={hero.image.alt}
                fill
                preload
                sizes="100vw"
                className="object-cover object-[30%_50%]"
              />
            </div>
            <div className={`absolute right-0 bottom-4 left-4 hidden md:block ${styles.news}`}>
              <NewsCarousel items={news} variant="glass" />
            </div>
          </div>

          {/* The white step under the headline (desktop composition only) */}
          <div aria-hidden="true" className="hidden xl:block">
            <div className={styles.stepTop} />
            <div className={styles.filletTopLeft} />
            <div className={styles.filletTopRight} />
          </div>
        </div>

        <div className="mt-6 md:hidden">
          <NewsCarousel items={news} variant="solid" />
        </div>
      </div>
    </HomeHeroMotion>
  );
}

// The headline on two rows at most: the first two admin lines share the top
// row and the last one sits in the white step ("The Details That Make" /
// "The Product"); line 2 is bold, the rest light. Each word has its own mask
// so the entrance can raise them one by one. Below 1280px the words simply
// wrap, balanced, at a size that keeps them to two lines. Screen readers get
// the sentence once, from the sr-only copy in the h1.
function HeadlineRows({ lines }: { lines: readonly string[] }) {
  const rows = [lines.slice(0, -1), lines.slice(-1)].map((row, r) =>
    row.flatMap((line, j) => {
      const bold = r === 0 && j === 1;
      return line.split(/\s+/).filter(Boolean).map((word) => ({ word, bold }));
    }),
  );
  return (
    <span aria-hidden="true">
      {rows.map((row, r) => (
        <span key={r} className={styles.row}>
          {row.map(({ word, bold }, i) => (
            <span key={i}>
              <span className="inline-block overflow-hidden pb-[0.06em] align-bottom">
                <span data-hero-word data-enter className={`inline-block ${bold ? "font-bold" : "font-light"}`}>
                  {word}
                </span>
              </span>{" "}
            </span>
          ))}
        </span>
      ))}
    </span>
  );
}

// The company's line set around a circle that turns slowly, with "A&N" upright
// in the middle (desktop only, decorative: the same facts are in the
// announcement bar and the site description). The text is spaced to fill the
// whole circle exactly (textLength = the path's circumference, 2π × 80), and
// its spaces are kept (white-space: pre) so the join reads like the rest.
const RING_TEXT = "YKK • COATS • VELCRO® BRAND • SINCE 1968 • ";

function BrandRing() {
  return (
    <div aria-hidden="true" className={`hidden text-navy xl:flex ${styles.ringCell}`}>
      <div data-hero-ring data-enter className={styles.ring}>
        <svg viewBox="0 0 200 200" className={styles.ringSpin}>
          <defs>
            <path id="hero-ring-path" d="M 20,100 a 80,80 0 1,1 160,0 a 80,80 0 1,1 -160,0" />
          </defs>
          <text fill="currentColor" fontSize="17" fontWeight="500" style={{ whiteSpace: "pre" }}>
            <textPath href="#hero-ring-path" textLength="502.65" lengthAdjust="spacing">
              {RING_TEXT}
            </textPath>
          </text>
        </svg>
        <span className={styles.ringCore}>A&amp;N</span>
      </div>
    </div>
  );
}

// "Trusted by 500+ manufacturers" → ["Trusted by 500+", "manufacturers"]
function trustLines(text: string) {
  const words = text.split(" ");
  return words.length > 3 ? [words.slice(0, -1).join(" "), words[words.length - 1]] : [text];
}

function TrustBadge() {
  return (
    <div
      data-hero-badge
      className={`absolute top-1 right-6 z-20 hidden w-[200px] lg:block ${styles.badge}`}
    >
      <div className={`flex items-center ${styles.avatars}`}>
        {hero.trust.avatars.map((src, i) => (
          <Image
            key={src}
            data-hero-avatar
            data-enter
            src={src}
            alt=""
            width={36}
            height={36}
            className={`size-9 rounded-full border-2 border-white object-cover ${i ? "-ml-2.5" : ""}`}
          />
        ))}
        <span data-hero-plus data-enter className="ml-1.5 text-xl/7 font-normal text-navy" aria-hidden="true">
          +
        </span>
      </div>
      <div className={`mt-4 flex gap-1 overflow-hidden text-star ${styles.stars}`} aria-label="Rated 5 out of 5">
        {Array.from({ length: 5 }, (_, i) => (
          <Icon key={i} name="star" size={13} data-hero-star data-enter />
        ))}
      </div>
      {/* Each line slides up out of its own mask */}
      <p className={`mt-3.5 max-w-[140px] text-[13px]/5 font-medium text-navy ${styles.trust}`}>
        <span className="sr-only">{hero.trust.text}</span>
        {trustLines(hero.trust.text).map((line) => (
          <span key={line} aria-hidden="true" className="block overflow-hidden">
            <span data-hero-trust-line data-enter className="block">
              {line}
            </span>
          </span>
        ))}
      </p>
    </div>
  );
}
