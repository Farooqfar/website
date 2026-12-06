import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import Button from "@/components/ui/Button";
import { inputClass } from "@/components/ui/Field";
import { PREVIEW_API, safeNext } from "@/lib/preview-lock";
import { siteConfig } from "@/config/site";

// The preview lock's password page (see lib/preview-lock.ts). Shown instead
// of the site while PREVIEW_PASSWORD is set; outside the shop layout, so it
// has no header, menus or basket. The form is plain HTML and posts to
// /api/preview, so it works before any script loads.
export const metadata: Metadata = {
  title: "Website preview",
  robots: { index: false, follow: false },
};

const messages = {
  wrong: "That password isn't right. Check the one you were sent and try again.",
  busy: "Too many tries. Wait a few minutes, then try again.",
} as const;

export default function PreviewPage({ searchParams }: PageProps<"/preview">) {
  return (
    <main id="main" className="grid min-h-svh place-items-center bg-surface px-4 py-12">
      <div className="w-full max-w-[440px] border border-line bg-white px-6 py-10 sm:px-10">
        {/* The logo file has white space around the mark, so it's cropped
            the same way as in the checkout header */}
        <div className="relative h-12 w-[77px] overflow-hidden">
          <Image
            src="/images/brand/an-logo.png"
            alt={siteConfig.name}
            width={105}
            height={132}
            unoptimized
            loading="eager"
            className="absolute -top-[30px] -left-[4.4px] h-[105.6px] w-[84px] max-w-none object-cover"
          />
        </div>

        <h1 className="mt-8 text-[28px]/[1.2] font-semibold tracking-[-0.02em] text-navy">Website preview</h1>
        <p className="mt-3 text-[15px]/[1.65] text-body">
          This is a private preview of the new {siteConfig.name} website. Enter the password you were sent to view it.
        </p>

        <Suspense fallback={<PasswordForm />}>
          <FormWithQuery searchParams={searchParams} />
        </Suspense>

        <p className="mt-8 border-t border-line pt-5 text-[13px]/[1.6] text-muted">
          The site is still being finished: products, prices and some text are samples.
        </p>
      </div>
    </main>
  );
}

// The page asked for, and the error from a wrong password, come in the address
async function FormWithQuery({ searchParams }: { searchParams: PageProps<"/preview">["searchParams"] }) {
  const query = await searchParams;
  const error = query.error === "wrong" || query.error === "busy" ? query.error : undefined;
  return <PasswordForm next={safeNext(query.next)} error={error} />;
}

function PasswordForm({ next = "/", error }: { next?: string; error?: keyof typeof messages }) {
  return (
    <form method="post" action={PREVIEW_API} className="mt-8">
      <input type="hidden" name="next" value={next} />
      <label htmlFor="preview-password" className="mb-1.5 block text-[13px]/[1.4] font-medium text-black">
        Password
      </label>
      <input
        id="preview-password"
        name="password"
        type="password"
        required
        autoFocus
        autoComplete="current-password"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "preview-password-error" : undefined}
        className={inputClass}
      />
      {error ? (
        <p id="preview-password-error" role="alert" className="mt-1.5 text-[13px]/[1.4] text-red-700">
          {messages[error]}
        </p>
      ) : null}
      <Button type="submit" className="mt-6 w-full">
        View the preview
      </Button>
    </form>
  );
}
