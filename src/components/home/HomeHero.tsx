import Image from "next/image";
import Link from "next/link";
import Icon from "@/components/ui/Icon";
import HeroSlider from "@/components/home/HeroSlider";
import NewsCarousel from "@/components/home/NewsCarousel";
import FadeContent from "@/components/reactbits/FadeContent";
import { hero, news } from "@/config/home";
import { getHomeHero } from "@/lib/content/service";
import styles from "./HomeHero.module.css";

// Homepage hero: the full-bleed cover design (Figma 1YpskL6fOPIhPfwJ5xjvcv,
// frame 4013:32), with the glass "New" cards on the right.
//
// Photos fill the hero and change every few seconds with the shutters effect
// (HeroSlider). Over them: a dark gradient, the headline (admin lines 1 and 3
// Light, line 2 Bold), the intro, two buttons, and along the bottom the
// trust badge, the slide dots and the arrows. The hero fills the screen
// under the header and never more: from 1024px every size is a Figma pixel
// times --hu, which follows the screen's height and width
// (HomeHero.module.css). Below 1024px it stacks, and the "New" cards move
// under the photo. The content fades in with React Bits' FadeContent.
// The headline and intro come from the admin (Content); the rest from
// config/home.ts.
export default async function HomeHero() {
  const copy = await getHomeHero();
  return (
    <>
      <section aria-labelledby="hero-title" className={styles.hero}>
        <HeroSlider slides={hero.slides} />
        <div aria-hidden="true" className={styles.overlay} />

        <div className={styles.inner}>
          <div className={styles.copy}>
            <FadeContent blur duration={1100}>
              <h1 id="hero-title" className={styles.title}>
                {copy.lines.map((line, i) => (
                  <span key={i} className={i === 1 ? "font-bold" : "font-light"}>
                    {line}{" "}
                  </span>
                ))}
              </h1>
            </FadeContent>
            <FadeContent blur duration={1000} delay={150}>
              <p className={styles.intro}>{copy.intro}</p>
            </FadeContent>
            <FadeContent blur duration={1000} delay={300} className={styles.actions}>
              <Link href={hero.primary.href} className={`${styles.button} ${styles.primary}`}>
                {hero.primary.label}
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
                  <path
                    d="M3.33 10h13.34m-5 5 5-5-5-5"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </Link>
              <Link href={hero.secondary.href} className={`${styles.button} ${styles.secondary}`}>
                {hero.secondary.label}
              </Link>
            </FadeContent>
          </div>

          <FadeContent blur duration={1000} delay={450} className={styles.badge}>
            <TrustBadge />
          </FadeContent>

          {/* Glass cards on the photo, from 1024px */}
          <FadeContent blur duration={1100} delay={400} className={styles.news}>
            <NewsCarousel items={news} variant="glass" />
          </FadeContent>
        </div>
      </section>

      {/* Below 1024px the cards sit under the photo */}
      <FadeContent blur duration={900} className="mx-auto w-full max-w-site px-4 pt-6 pb-2 md:px-8 lg:hidden">
        <NewsCarousel items={news} variant="solid" />
      </FadeContent>
    </>
  );
}

function TrustBadge() {
  return (
    <div className="flex items-center">
      <div className="flex items-center" aria-hidden="true">
        {hero.trust.avatars.map((src, i) => (
          <Image
            key={src}
            src={src}
            alt=""
            width={36}
            height={36}
            className={`${styles.avatar} rounded-full border-2 border-white object-cover ${i ? styles.avatarOverlap : ""}`}
          />
        ))}
        <span className={styles.plus}>+</span>
      </div>
      <div className={styles.trust}>
        <div className="flex gap-1 text-star" role="img" aria-label="Rated 5 out of 5">
          {Array.from({ length: 5 }, (_, i) => (
            <Icon key={i} name="star" size={12} className={styles.star} />
          ))}
        </div>
        <p className={styles.trustText}>{hero.trust.text}</p>
      </div>
    </div>
  );
}
