import Image from "next/image";
import Link from "next/link";
import AnnouncementBar from "@/components/layout/AnnouncementBar";
import HeaderSearch from "@/components/layout/HeaderSearch";
import MainNav from "@/components/layout/MainNav";
import AccountLinks from "@/components/layout/AccountLinks";
import MobileMenu from "@/components/layout/MobileMenu";
import BasketButton from "@/components/layout/BasketButton";
import Container from "@/components/ui/Container";
import { siteConfig } from "@/config/site";
import { getMenu } from "@/lib/catalog/service";
import { getAnnouncements } from "@/lib/content/service";

// Site header: navy announcement bar, then an 88px bar with the logo on the
// left, the main navigation (with hover drop-downs) next to it and the
// customer actions on the right. Below 1280px the nav moves into MobileMenu
// and search gets its own row.
export default async function SiteHeader() {
  const [menus, announcements] = await Promise.all([getMenu(), getAnnouncements()]);

  return (
    <header className="relative z-30 bg-white">
      <AnnouncementBar messages={announcements} />

      <Container className="flex h-16 items-center gap-3 xl:h-22 xl:gap-0">
        <MobileMenu />

        {/* Logo. The artwork has white space around it, so it's cropped to
            96x60 exactly as in the design. */}
        <Link
          href="/"
          aria-label={`${siteConfig.name} home`}
          className="relative block h-12 w-[77px] shrink-0 overflow-hidden xl:mr-10 xl:h-15 xl:w-24 min-[1440px]:mr-12"
        >
          <Image
            src="/images/brand/an-logo.png"
            alt=""
            width={105}
            height={132}
            loading="eager"
            className="absolute -top-[30px] -left-[4.4px] h-[105.6px] w-[84px] max-w-none object-cover xl:-top-[37.5px] xl:-left-[5.5px] xl:h-[132px] xl:w-[105px]"
          />
        </Link>

        <MainNav menus={menus} />

        {/* Right: search, trade account, log in, basket */}
        <div className="ml-auto flex items-center gap-5 min-[1440px]:gap-6">
          <HeaderSearch className="hidden w-48 xl:flex min-[1440px]:w-70" />
          <AccountLinks />
          <BasketButton />
        </div>
      </Container>

      {/* Search on its own row below 1280px */}
      <Container className="pb-3 xl:hidden">
        <HeaderSearch className="flex w-full" />
      </Container>
    </header>
  );
}
