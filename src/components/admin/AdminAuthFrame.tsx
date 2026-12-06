import type { ReactNode } from "react";
import { AdminLogo } from "@/components/admin/AdminShell";

// The frame around the admin sign-in and invite pages
export default function AdminAuthFrame({ title, text, children, footer }: { title: string; text: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <main id="main" className="grid min-h-dvh place-items-center bg-[#f6f7f9] px-5 py-12">
      <div className="w-full max-w-[420px]">
        <div className="mb-8 flex justify-center">
          <AdminLogo />
        </div>
        <div className="motion-load animate-[rise-in_0.5s_cubic-bezier(0.22,1,0.36,1)_both] border border-[#e2e6ec] bg-white p-8">
          <h1 className="text-2xl/[1.25] font-light text-navy">{title}</h1>
          <p className="mt-2 mb-7 text-[13px]/5 text-muted">{text}</p>
          {children}
        </div>
        {footer && <div className="mt-6 text-center text-xs/5 text-muted">{footer}</div>}
      </div>
    </main>
  );
}
