"use client";

import Image from "next/image";
import { useId, useRef, useState, type ReactNode } from "react";
import Icon from "@/components/ui/Icon";
import { useTokenMutation } from "@/hooks/useShop";
import { apiUpload, ApiRequestError } from "@/lib/api/client";
import { toast } from "@/lib/ui/toast";

// Picture uploads in the admin: category banners, sub-category cards and
// product photos. The file goes to /api/admin/uploads, which checks it and
// answers with the path the form saves.

const ACCEPT = "image/jpeg,image/png,image/webp,image/avif";

export function useUpload() {
  return useTokenMutation((file: File, token) => apiUpload<{ src: string }>("/api/admin/uploads", file, token));
}

const ratios = {
  banner: "aspect-[4.5/1]",
  card: "aspect-[3/4]",
  square: "aspect-square",
} as const;

export type LibraryImage = { src: string; label: string };

export function ImageField({
  label,
  value,
  onChange,
  shape = "card",
  hint,
  error,
  library = [],
  optional = false,
  overlay,
  className = "",
}: {
  label: string;
  value: string;
  onChange: (src: string) => void;
  shape?: keyof typeof ratios;
  hint?: ReactNode;
  error?: string;
  // Pictures already on the site, to pick instead of uploading
  library?: LibraryImage[];
  optional?: boolean;
  // Drawn over the picture, e.g. the banner's title as the shop shows it
  overlay?: ReactNode;
  className?: string;
}) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [picking, setPicking] = useState(false);
  const upload = useUpload();
  const [uploadError, setUploadError] = useState<string | null>(null);

  const send = (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    upload.mutate(file, {
      onSuccess: ({ src }) => {
        onChange(src);
        setPicking(false);
        toast.success("Picture uploaded");
      },
      onError: (e) => {
        const message = e instanceof ApiRequestError ? (e.fields?.file?.[0] ?? e.message) : "The upload didn't finish. Try again.";
        setUploadError(message);
      },
    });
  };

  const shown = uploadError ?? error;

  return (
    <div className={className}>
      <p id={`${id}-label`} className="mb-1.5 text-xs/4 font-medium text-navy">
        {label}
        {optional && <span className="font-normal text-muted"> (optional)</span>}
      </p>
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          send(e.dataTransfer.files[0]);
        }}
        className={`relative isolate overflow-hidden border ${ratios[shape]} ${
          dragging ? "border-navy bg-[#eef2f7]" : shown ? "border-red-600" : value ? "border-[#e2e6ec] bg-[#f5f5f7]" : "border-dashed border-[#c3ccd7] bg-[#fafbfc]"
        } transition-colors`}
      >
        {value ? (
          <>
            <Image src={value} alt="" fill sizes={shape === "banner" ? "(min-width: 1280px) 720px, 90vw" : "320px"} className="-z-10 object-cover" />
            {overlay}
          </>
        ) : (
          <button
            type="button"
            onClick={() => input.current?.click()}
            className="absolute inset-0 flex flex-col items-center justify-center gap-2 px-4 text-center text-muted hover:text-navy"
          >
            <Icon name="gallery" size={24} />
            <span className="text-xs/4">Drop a picture here or click to upload</span>
            <span className="text-[11px]/4 text-muted">JPG, PNG, WebP or AVIF, up to 6 MB</span>
          </button>
        )}
        {upload.isPending && (
          <div className="absolute inset-0 z-10 grid place-items-center bg-white/75 text-xs font-medium text-navy" role="status">
            <span className="flex items-center gap-2">
              <span aria-hidden="true" className="size-3.5 animate-spin rounded-full border-2 border-navy/30 border-t-navy" />
              Uploading…
            </span>
          </div>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-labelledby={`${id}-label`}
        onChange={(e) => {
          send(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <button type="button" onClick={() => input.current?.click()} disabled={upload.isPending} className="inline-flex items-center gap-1.5 text-xs font-medium text-navy hover:underline disabled:opacity-50">
          <Icon name="upload" size={14} />
          {value ? "Replace" : "Upload"}
        </button>
        {library.length > 0 && (
          <button type="button" onClick={() => setPicking((v) => !v)} aria-expanded={picking} className="inline-flex items-center gap-1.5 text-xs font-medium text-navy hover:underline">
            <Icon name="gallery" size={14} />
            {picking ? "Close the library" : "Choose from the site"}
          </button>
        )}
        {value && optional && (
          <button type="button" onClick={() => onChange("")} className="inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-red-700">
            <Icon name="trash" size={14} />
            Remove
          </button>
        )}
      </div>
      {picking && (
        <ul className="mt-3 grid grid-cols-3 gap-2 sm:grid-cols-4" aria-label="Pictures already on the site">
          {library.map((img) => (
            <li key={img.src}>
              <button
                type="button"
                onClick={() => {
                  onChange(img.src);
                  setPicking(false);
                }}
                aria-pressed={img.src === value}
                title={img.label}
                className={`relative block aspect-square w-full overflow-hidden border bg-[#f5f5f7] ${img.src === value ? "border-navy shadow-[0_0_0_1px_var(--color-navy)]" : "border-[#e2e6ec] hover:border-[#9aa6b6]"}`}
              >
                <Image src={img.src} alt={img.label} fill sizes="96px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {shown ? (
        <p className="mt-1.5 flex items-start gap-1.5 text-xs/4 text-red-700">
          <Icon name="danger" size={14} className="mt-px" />
          {shown}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-[11px]/4 text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

// The banner as the shop shows it: eyebrow, title and breadcrumb over the
// picture (components/shop/PageHero.tsx, drawn smaller)
export function BannerPreview({ title, trail, overlay = true }: { title: string; trail: string; overlay?: boolean }) {
  return (
    <div className="absolute inset-0 flex items-center justify-center text-center text-white">
      {overlay && <div className="absolute inset-0 -z-[1] bg-[linear-gradient(180deg,rgb(11_42_91/0.55),rgb(11_42_91/0.72))]" />}
      <div className="px-4">
        <p className="text-[8px]/3 font-medium tracking-[0.25em] text-white/85 uppercase sm:text-[9px]">Explore our products</p>
        <p className="mt-1.5 text-base/tight font-semibold uppercase sm:text-xl">{title || "Category name"}</p>
        <p className="mt-1 text-[9px]/3 text-white/80 sm:text-[10px]">{trail}</p>
      </div>
    </div>
  );
}
