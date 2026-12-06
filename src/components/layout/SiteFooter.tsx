import Image from "next/image";
import Link from "next/link";
import BackToTop from "@/components/layout/BackToTop";
import Container from "@/components/ui/Container";
import { siteConfig } from "@/config/site";

// Footer from the homepage design (Figma node 2109:2): dark navy, brand
// column with the white logo, three link columns, then a bottom bar.
export default function SiteFooter() {
  const { about, social, columns } = siteConfig.footer;
  return (
    <footer className="mt-auto bg-[#0c1e36] text-white">
      <Container className="pt-16 pb-8 lg:pt-20">
        <div className="flex flex-col gap-12 lg:flex-row lg:justify-between">
          {/* Brand */}
          <div className="max-w-90">
            <Link href="/" aria-label={`${siteConfig.name} home`} className="relative block h-20 w-32 overflow-hidden">
              <Image
                src="/images/brand/an-logo-white-mask.png"
                alt=""
                width={140}
                height={176}
                className="absolute -top-[50px] -left-[7.3px] h-[176px] w-[140px] max-w-none brightness-0 invert"
              />
            </Link>
            <p className="mt-7 text-sm/6 text-white/80">{about}</p>
            <p className="mt-8 text-xs/4 font-semibold tracking-[0.18em] text-white/60 uppercase">Follow us</p>
            <ul className="mt-4 flex gap-2">
              {social.map((s) => (
                <li key={s.label}>
                  <a
                    href={s.href}
                    target={s.href.startsWith("http") ? "_blank" : undefined}
                    rel={s.href.startsWith("http") ? "noopener noreferrer" : undefined}
                    aria-label={s.label}
                    className="grid size-10 place-items-center border border-white/20 transition-colors hover:border-white hover:bg-white/10"
                  >
                    <Image src={s.icon} alt="" width={20} height={20} />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Link columns */}
          <div className="grid grid-cols-2 gap-x-12 gap-y-10 sm:grid-cols-3 lg:gap-x-10 xl:gap-x-12">
            {columns.map((col) => (
              <nav key={col.title} aria-label={col.title} className="lg:w-40 xl:w-50">
                <h2 className="text-xs/4 font-semibold tracking-[0.18em] text-white/60 uppercase">{col.title}</h2>
                <ul className="mt-6 space-y-4">
                  {col.links.map((link) => (
                    <li key={link.href}>
                      <Link href={link.href} className="link-draw pb-0.5 text-sm/[1.3] text-white/90 hover:text-white">
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mt-16 flex flex-col-reverse gap-4 border-t border-white/15 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[13px]/5 text-white/60">© 2026 A&N Trimmings. All rights reserved.</p>
          <BackToTop />
        </div>
      </Container>
    </footer>
  );
}
