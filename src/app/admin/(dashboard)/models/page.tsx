import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminLinkButton, AdminSkeleton, Card, NoAccess, PageHeader, Stat, StatStrip } from "@/components/admin/AdminUI";
import { ModelLibrary, UploadButton, type ModelRow } from "@/components/admin/ModelLibrary";
import Icon from "@/components/ui/Icon";
import { canChange } from "@/config/admin";
import { getCatalog } from "@/lib/catalog/source";
import { requireAdminPage } from "@/lib/server/admin";
import { readStore } from "@/lib/server/store";

export const metadata: Metadata = { title: "3D models" };

// PLACEHOLDER: the number of models in the client's plan, from the proposal
const PLAN = 40;

const rules = [
  { icon: "document" as const, title: "GLB or GLTF", text: "One file with its textures packed in" },
  { icon: "download" as const, title: "Under 4 MB", text: "So it opens fast on a phone" },
  { icon: "ruler" as const, title: "True size", text: "Modelled in millimetres, centred" },
  { icon: "gallery" as const, title: "2K textures", text: "Or smaller, in PNG or JPG" },
];

async function Models() {
  const { staff, allowed } = await requireAdminPage("/admin/models", "products");
  if (!allowed) return <NoAccess area="3D models" />;
  const data = await readStore();
  const bySlug = new Map((await getCatalog()).products.map((p) => [p.slug, p]));
  const rows: ModelRow[] = data.models.map((m) => {
    const p = bySlug.get(m.slug);
    return { ...m, product: data.productEdits[m.slug]?.name ?? p?.name ?? m.slug, image: p?.image.src ?? "/images/brand/an-logo.png" };
  });
  const live = rows.filter((m) => m.status === "live").length;
  const review = rows.filter((m) => m.status === "review" || m.status === "too_large").length;
  const used = rows.filter((m) => m.file).length;
  const opens = rows.reduce((s, m) => s + m.opens, 0);
  const change = canChange(staff.role, "products");

  return (
    <div className="space-y-6">
      <PageHeader
        title="3D models"
        text={`${live} of the ${PLAN} models in your plan are live in the product viewer`}
        actions={
          <>
            <AdminLinkButton href="#upload-rules" icon="document">
              Upload rules
            </AdminLinkButton>
            {change && <UploadButton />}
          </>
        }
      />
      <StatStrip>
        <Stat label="Live" value={live} note="Shown in the product viewer" />
        <Stat label="In review" value={review} note="Checked before they go live" />
        <Stat label="Left in your plan" value={Math.max(0, PLAN - used)} note={`Of ${PLAN} models included`} />
        <Stat label="Viewer opens" value={opens.toLocaleString("en-GB")} note="Last 30 days" />
      </StatStrip>
      <ModelLibrary models={rows} canChange={change} />
      <Card id="upload-rules" title="Upload rules" text="Files that break a rule are held back and the uploader is told why" className="scroll-mt-24 xl:mr-[344px]">
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {rules.map((r) => (
            <li key={r.title}>
              <Icon name={r.icon} size={18} className="text-navy" />
              <p className="mt-2 text-[13px]/5 font-medium text-ink">{r.title}</p>
              <p className="text-xs/5 text-muted">{r.text}</p>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

export default function ModelsPage() {
  return (
    <Suspense fallback={<AdminSkeleton />}>
      <Models />
    </Suspense>
  );
}
