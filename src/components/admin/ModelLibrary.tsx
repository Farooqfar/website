"use client";

import Image from "next/image";
import { useState } from "react";
import { Card, StatusDot, Thumb, buttonStyles, table, type Tone } from "@/components/admin/AdminUI";
import { useAdminAction } from "@/components/admin/AdminForm";
import Dialog from "@/components/ui/Dialog";
import Icon from "@/components/ui/Icon";
import type { ModelStatus } from "@/lib/store/types";

export type ModelRow = {
  id: string;
  file: string | null;
  sizeMb: number | null;
  polygons: number | null;
  textures: string | null;
  status: ModelStatus;
  opens: number;
  updatedAt: string;
  product: string;
  image: string;
};

const MAX_MB = 4;
const statusLabel: Record<ModelStatus, string> = { live: "Live", review: "In review", too_large: "Too large", to_upload: "To upload" };
const statusTone: Record<ModelStatus, Tone> = { live: "green", review: "orange", too_large: "red", to_upload: "grey" };
const day = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long" });

// The model library and the panel for the chosen model, as in the design.
// Approving and taking offline work now; uploading needs file storage.
export function ModelLibrary({ models, canChange }: { models: ModelRow[]; canChange: boolean }) {
  const [selected, setSelected] = useState(models[0]?.id);
  const [upload, setUpload] = useState(false);
  const m = models.find((x) => x.id === selected) ?? models[0];
  const act = useAdminAction<{ id: string; action: "publish" | "offline" | "approve" }>("PATCH", "/api/admin/models", {
    success: (r) => ((r as { model: { status: ModelStatus } }).model.status === "live" ? "Published. Customers see it in the product viewer." : "Taken offline. The product shows photos only."),
  });

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
      <Card title="Model library" text="One model per product, shared by all its colours" flush>
        <div className={table.wrap}>
          <table className={`${table.table} min-w-[620px]`}>
            <thead>
              <tr>
                <th className={table.th}>Model</th>
                <th className={table.th}>Product</th>
                <th className={`${table.th} text-right`}>Size</th>
                <th className={`${table.th} text-right`}>Polygons</th>
                <th className={table.th}>Status</th>
              </tr>
            </thead>
            <tbody>
              {models.map((x) => (
                <tr key={x.id} aria-selected={x.id === m?.id} onClick={() => setSelected(x.id)} className={`cursor-pointer ${x.id === m?.id ? "bg-[#f2f4f7]" : table.row}`}>
                  <td className={table.td}>
                    <button type="button" onClick={() => setSelected(x.id)} className="flex items-center gap-3 text-left">
                      <Thumb src={x.image} />
                      <span className="min-w-0">
                        <span className="block max-w-56 truncate font-medium text-ink">{x.product}</span>
                        <span className="block max-w-56 truncate text-xs text-muted">{x.file ?? "No file yet"}</span>
                      </span>
                    </button>
                  </td>
                  <td className={`${table.td} max-w-56 truncate text-body`}>{x.product}</td>
                  <td className={`${table.td} ${table.num} ${x.sizeMb !== null && x.sizeMb > MAX_MB ? "font-medium text-red-700" : "text-body"}`}>{x.sizeMb !== null ? `${x.sizeMb} MB` : ""}</td>
                  <td className={`${table.td} ${table.num} text-body`}>{x.polygons?.toLocaleString("en-GB") ?? ""}</td>
                  <td className={table.td}>
                    <StatusDot tone={statusTone[x.status]}>{statusLabel[x.status]}</StatusDot>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {m && (
        <Card title={m.product} text={m.status === "live" ? `Live since ${day(m.updatedAt)}` : m.file ? `Uploaded ${day(m.updatedAt)}` : "Waiting for a file"} action={<StatusDot tone={statusTone[m.status]}>{statusLabel[m.status]}</StatusDot>}>
          <div className="relative aspect-[4/3] overflow-hidden border border-[#eef1f5] bg-[#f5f5f7]">
            <Image src={m.image} alt="" fill sizes="320px" className="object-contain p-3" />
          </div>
          <dl className="mt-4 space-y-2 text-[13px]/5">
            {[
              ["File", m.file ?? "None yet"],
              ["Format", m.file ? "GLB 2.0" : ""],
              ["Size", m.sizeMb !== null ? `${m.sizeMb} MB of ${MAX_MB} MB` : ""],
              ["Polygons", m.polygons?.toLocaleString("en-GB") ?? ""],
              ["Textures", m.textures ?? ""],
              ["Viewer opens", m.status === "live" ? `${m.opens.toLocaleString("en-GB")} in 30 days` : ""],
            ]
              .filter(([, v]) => v)
              .map(([k, v]) => (
                <div key={k} className="flex justify-between gap-4">
                  <dt className="text-muted">{k}</dt>
                  <dd className={`text-right break-all text-ink ${k === "Size" && m.sizeMb !== null && m.sizeMb > MAX_MB ? "text-red-700" : ""}`}>{v}</dd>
                </div>
              ))}
          </dl>
          {m.status === "too_large" && <p className="mt-3 text-xs/5 text-red-700">Over the {MAX_MB} MB rule. Ask the modeller for a lighter file with 2K textures.</p>}
          {canChange && (
            <div className="mt-5 flex flex-wrap gap-2">
              <button type="button" onClick={() => setUpload(true)} className={buttonStyles.small}>
                <Icon name="upload" size={14} />
                {m.file ? "Replace file" : "Upload file"}
              </button>
              {m.status === "live" && (
                <button type="button" disabled={act.isPending} onClick={() => act.run({ id: m.id, action: "offline" })} className={`${buttonStyles.small} border-red-300 text-red-700 hover:border-red-600`}>
                  Take offline
                </button>
              )}
              {m.status === "review" && (
                <button type="button" disabled={act.isPending} onClick={() => act.run({ id: m.id, action: "approve" })} className={`${buttonStyles.small} border-navy`}>
                  Approve and publish
                </button>
              )}
            </div>
          )}
        </Card>
      )}

      <UploadDialog open={upload} onClose={() => setUpload(false)} />
    </div>
  );
}

export function UploadButton() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={buttonStyles.primary}>
        <Icon name="upload" size={16} />
        Upload model
      </button>
      <UploadDialog open={open} onClose={() => setOpen(false)} />
    </>
  );
}

// PLACEHOLDER: uploads switch on with file storage (S3 or similar) in the
// backend phase. Until then the dialog says what the file needs.
function UploadDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} title="Upload a 3D model" description="Model uploads switch on when file storage is connected in the backend phase. Send files to the web team until then.">
      <ul className="grid gap-3 text-[13px]/5 text-ink">
        <li className="flex gap-2.5"><Icon name="document" size={16} className="mt-0.5 text-navy" />One GLB or GLTF file with its textures packed in</li>
        <li className="flex gap-2.5"><Icon name="download" size={16} className="mt-0.5 text-navy" />Under {MAX_MB} MB, so it opens fast on a phone</li>
        <li className="flex gap-2.5"><Icon name="ruler" size={16} className="mt-0.5 text-navy" />True size, modelled in millimetres and centred</li>
        <li className="flex gap-2.5"><Icon name="gallery" size={16} className="mt-0.5 text-navy" />Textures at 2K or smaller, in PNG or JPG</li>
      </ul>
      <div className="mt-6 flex justify-end">
        <button type="button" onClick={onClose} className={buttonStyles.secondary}>
          Close
        </button>
      </div>
    </Dialog>
  );
}
