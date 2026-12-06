"use client";

import Image from "next/image";
import Link from "next/link";
import { useSession } from "@/hooks/useShop";
import { siteConfig } from "@/config/site";

// "B2B" and "Log in" in the header. Once someone signs in, "Log in" becomes
// their first name and links to their account (or the trade portal), and an
// approved trade account's "B2B" link opens the portal.
export default function AccountLinks() {
  const { data } = useSession();
  const account = data?.account;
  const { trade, login } = siteConfig.account;
  const tradeActive = account?.type === "trade" && account.status === "active";
  const accountHref = tradeActive ? "/trade" : account?.type === "trade" ? "/trade/login" : "/account";

  return (
    <>
      <Link
        href={tradeActive ? "/trade" : trade.href}
        className="link-draw hidden items-center gap-2 pb-0.5 text-sm/[1.4] font-medium whitespace-nowrap text-navy xl:flex"
      >
        <Image src="/icons/briefcase.svg" alt="" width={20} height={20} />
        {trade.label}
      </Link>
      <Link
        href={account ? accountHref : login.href}
        className="link-draw hidden max-w-36 items-center gap-2 pb-0.5 text-sm/[1.4] font-medium whitespace-nowrap text-navy xl:flex"
        aria-label={account ? `Your account, signed in as ${account.name}` : undefined}
      >
        <Image src="/icons/user.svg" alt="" width={20} height={20} />
        <span className="truncate">{account ? account.firstName : login.label}</span>
      </Link>
    </>
  );
}
