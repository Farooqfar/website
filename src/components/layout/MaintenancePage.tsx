import Image from "next/image";
import Link from "next/link";
import type { SiteStatus } from "@/lib/content/service";

// Shown in place of the shop while Settings > Website > Maintenance mode is
// on. The admin stays open, so staff can switch it off again.
export default function MaintenancePage({ status }: { status: SiteStatus }) {
  return (
    <main id="main" className="grid min-h-dvh place-items-center bg-white px-6 py-16">
      <div className="max-w-md text-center">
        <span className="relative mx-auto block h-16 w-[103px] overflow-hidden">
          <Image
            src="/images/brand/an-logo.png"
            alt={status.storeName}
            width={140}
            height={176}
            loading="eager"
            className="absolute -top-10 -left-1.5 h-[141px] w-28 max-w-none object-cover"
          />
        </span>
        <h1 className="mt-10 text-[28px]/[1.2] font-light text-navy">We&apos;re updating the shop</h1>
        <p className="mt-3 text-sm/6 text-body">
          {status.storeName} is closed for a short while. Orders placed before now are safe and will ship as usual.
        </p>
        <p className="mt-6 text-sm/6 text-body">
          Need something now? Email{" "}
          <Link href={`mailto:${status.storeEmail}`} className="font-semibold text-navy underline underline-offset-2">
            {status.storeEmail}
          </Link>
        </p>
      </div>
    </main>
  );
}
