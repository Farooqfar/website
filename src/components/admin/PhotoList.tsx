"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useUpload, type LibraryImage } from "@/components/admin/ImageField";
import Icon from "@/components/ui/Icon";
import { ApiRequestError } from "@/lib/api/client";

// A product's photos: upload several, pick from the site, make one the
// main photo (the first, used on cards and in the basket) or remove one.
export function PhotoList({
  value,
  onChange,
  library = [],
  error,
  max = 8,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  library?: LibraryImage[];
  error?: string;
  max?: number;
}) {
  const input = useRef<HTMLInputElement>(null);
  const upload = useUpload();
  const [picking, setPicking] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [queue, setQueue] = useState(0);
  const room = max - value.length;

  // One at a time, so each answer lands in order
  const send = async (files: File[]) => {
    const list = files.slice(0, room);
    if (!list.length) return;
    setUploadError(null);
    setQueue(list.length);
    let next = value;
    for (const file of list) {
      try {
        const { src } = await upload.mutateAsync(file);
        next = [...next, src];
        onChange(next);
      } catch (e) {
        setUploadError(e instanceof ApiRequestError ? (e.fields?.file?.[0] ?? e.message) : "An upload didn't finish. Try again.");
      }
      setQueue((n) => n - 1);
    }
  };

  const shown = uploadError ?? error;

  return (
    <div>
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-5" aria-label="Product photos">
        {value.map((src, i) => (
          <li key={`${src}-${i}`} className="group relative">
            <div className={`relative aspect-square overflow-hidden border bg-[#f5f5f7] ${i === 0 ? "border-navy" : "border-[#e2e6ec]"}`}>
              <Image src={src} alt="" fill sizes="160px" className="object-cover" />
              {i === 0 && <span className="absolute top-0 left-0 bg-navy px-1.5 py-0.5 text-[10px]/4 font-medium text-white">Main photo</span>}
            </div>
            <div className="mt-1.5 flex items-center justify-between gap-2 text-[11px]">
              {i > 0 ? (
                <button type="button" onClick={() => onChange([src, ...value.filter((_, j) => j !== i)])} className="font-medium text-navy hover:underline">
                  Make main
                </button>
              ) : (
                <span className="text-muted">On cards and lists</span>
              )}
              <button type="button" onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label={`Remove photo ${i + 1}`} className="grid size-6 place-items-center text-muted hover:text-red-700">
                <Icon name="trash" size={14} />
              </button>
            </div>
          </li>
        ))}
        {room > 0 && (
          <li>
            <button
              type="button"
              onClick={() => input.current?.click()}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                void send([...e.dataTransfer.files]);
              }}
              disabled={queue > 0}
              className={`flex aspect-square w-full flex-col items-center justify-center gap-1.5 border border-dashed px-2 text-center transition-colors ${
                dragging ? "border-navy bg-[#eef2f7] text-navy" : shown ? "border-red-600 text-muted" : "border-[#c3ccd7] bg-[#fafbfc] text-muted hover:border-navy hover:text-navy"
              }`}
            >
              {queue > 0 ? (
                <>
                  <span aria-hidden="true" className="size-4 animate-spin rounded-full border-2 border-navy/30 border-t-navy" />
                  <span className="text-[11px]/4" role="status">
                    Uploading {queue}…
                  </span>
                </>
              ) : (
                <>
                  <Icon name="upload" size={20} />
                  <span className="text-[11px]/4">{value.length ? "Add photos" : "Upload photos"}</span>
                </>
              )}
            </button>
          </li>
        )}
      </ul>
      <input
        ref={input}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/avif"
        className="sr-only"
        tabIndex={-1}
        aria-label="Upload product photos"
        onChange={(e) => {
          void send([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5">
        <p className="text-[11px]/4 text-muted">
          Square pictures on a plain background work best. Up to {max}, JPG, PNG, WebP or AVIF, 6 MB each
        </p>
        {library.length > 0 && room > 0 && (
          <button type="button" onClick={() => setPicking((v) => !v)} aria-expanded={picking} className="inline-flex items-center gap-1.5 text-xs font-medium text-navy hover:underline">
            <Icon name="gallery" size={14} />
            {picking ? "Close the library" : "Choose from the site"}
          </button>
        )}
      </div>
      {picking && (
        <ul className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8" aria-label="Pictures already on the site">
          {library.map((img) => {
            const used = value.includes(img.src);
            return (
              <li key={img.src}>
                <button
                  type="button"
                  disabled={used || room <= 0}
                  onClick={() => onChange([...value, img.src])}
                  title={img.label}
                  className={`relative block aspect-square w-full overflow-hidden border bg-[#f5f5f7] disabled:opacity-40 ${used ? "border-navy" : "border-[#e2e6ec] hover:border-[#9aa6b6]"}`}
                >
                  <Image src={img.src} alt={img.label} fill sizes="80px" className="object-cover" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
      {shown && (
        <p className="mt-2 flex items-start gap-1.5 text-xs/4 text-red-700">
          <Icon name="danger" size={14} className="mt-px" />
          {shown}
        </p>
      )}
    </div>
  );
}
