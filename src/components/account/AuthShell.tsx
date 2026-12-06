import Image from "next/image";
import type { ReactNode } from "react";
import Icon from "@/components/ui/Icon";
import type { IconName } from "@/components/ui/icon-data";

type Props = {
  eyebrow: string;
  title: string;
  intro?: ReactNode;
  // Left panel: photo, heading and what the account gives you
  aside: {
    image: string;
    eyebrow: string;
    title: string;
    points: { icon: IconName; title: string; text: string }[];
  };
  children: ReactNode;
  footer?: ReactNode;
};

// Sign-in, registration and password pages: a photo panel on the left with
// what the account is for, the form on the right. Below lg the panel goes
// and the form takes the page. The photo settles in and the form rises in
// once on load; with reduced motion both are simply there.
export default function AuthShell({ eyebrow, title, intro, aside, children, footer }: Props) {
  return (
    <main id="main" className="flex-1">
      <div className="grid lg:min-h-[calc(100svh-136px)] lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <aside className="relative isolate hidden overflow-hidden bg-navy text-white lg:flex lg:flex-col lg:justify-end">
          <Image
            src={aside.image}
            alt=""
            fill
            preload
            sizes="50vw"
            className="motion-load -z-10 animate-[settle_1.8s_cubic-bezier(0.22,1,0.36,1)_both] object-cover"
          />
          <div className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,rgb(11_42_91/0.35)_0%,rgb(11_42_91/0.7)_45%,rgb(8_30_66/0.94)_100%)]" />
          <div className="max-w-[560px] px-12 pt-24 pb-14 xl:px-16 xl:pb-16">
            <p className="text-xs/4 font-semibold tracking-[0.25em] text-white/75 uppercase">{aside.eyebrow}</p>
            <h2 className="mt-4 text-[38px]/[1.12] font-light xl:text-[44px]/[1.1]">{aside.title}</h2>
            <ul className="mt-10 border-t border-white/15">
              {aside.points.map((p, i) => (
                <li
                  key={p.title}
                  style={{ animationDelay: `${0.35 + i * 0.08}s` }}
                  className="motion-load flex animate-[rise-in_0.6s_cubic-bezier(0.22,1,0.36,1)_both] gap-4 border-b border-white/15 py-4"
                >
                  <Icon name={p.icon} size={20} className="mt-0.5 shrink-0 text-white/85" />
                  <span>
                    <span className="block text-[15px]/6 font-medium">{p.title}</span>
                    <span className="block text-[13px]/5 text-white/65">{p.text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </aside>

        <section className="flex items-start justify-center px-4 py-14 sm:px-8 sm:py-20 lg:items-center">
          <div className="motion-load w-full max-w-[460px] animate-[rise-in_0.6s_cubic-bezier(0.22,1,0.36,1)_0.1s_both]">
            <p className="text-xs/4 font-semibold tracking-[0.25em] text-[#0b2d5b] uppercase">{eyebrow}</p>
            <h1 className="mt-3 text-[34px]/[1.15] font-light text-navy sm:text-[40px]/[1.1]">{title}</h1>
            {intro && <div className="mt-3 text-[15px]/7 text-body">{intro}</div>}
            <div className="mt-8">{children}</div>
            {footer && <div className="mt-10 border-t border-[#e2e6ec] pt-6 text-sm/6 text-body">{footer}</div>}
          </div>
        </section>
      </div>
    </main>
  );
}
