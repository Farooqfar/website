"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AdminLinkButton, Card, PageHeader, StatusDot, buttonStyles } from "@/components/admin/AdminUI";
import { Field, SelectInput, TextAreaField, ToggleRow, useAdminAction } from "@/components/admin/AdminForm";
import { BannerPreview, ImageField, type LibraryImage } from "@/components/admin/ImageField";
import Dialog from "@/components/ui/Dialog";
import Icon from "@/components/ui/Icon";
import type { CatalogAction } from "@/lib/forms/admin-schemas";
import { toast } from "@/lib/ui/toast";

// Categories and sub-categories in the admin. A category's banner is the
// picture at the top of its page on the shop (with "Explore our products",
// its name and the breadcrumb over it); a sub-category has a card picture
// on the category page and, if set, its own banner on its product list.

type Result = { ok: true; slug: string };
const useCatalog = (success?: string) => useAdminAction<CatalogAction, Result>("POST", "/api/admin/catalog", { success });

const bannerHint = "A wide picture, at least 1920 × 480. The shop crops the top and bottom on small screens";

// ------------------------------------------------------------- categories

export function NewCategoryButton({ library }: { library: LibraryImage[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState({ name: "", description: "", banner: "" });
  const act = useCatalog();
  const set = (patch: Partial<typeof values>) => setValues((v) => ({ ...v, ...patch }));

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={buttonStyles.primary}>
        <Icon name="plus" size={16} />
        Add category
      </button>
      <Dialog open={open} onClose={() => setOpen(false)} title="Add a category" description="It gets its own page on the shop and a place in the Products menu. Add sub-categories to it next." className="text-left sm:max-w-[640px]">
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            act.run(
              { action: "category_save", ...values, hidden: true },
              {
                onSuccess: (r) => {
                  toast.success(`${values.name} added. It stays hidden until you show it`);
                  setOpen(false);
                  setValues({ name: "", description: "", banner: "" });
                  router.push(`/admin/categories/${r.slug}`);
                },
              },
            );
          }}
        >
          <Field label="Name" value={values.name} onChange={(e) => set({ name: e.target.value })} error={act.errors.name?.[0]} placeholder="Elastic and webbing" required maxLength={60} />
          <TextAreaField label="Short description" rows={3} value={values.description} onChange={(e) => set({ description: e.target.value })} error={act.errors.description?.[0]} hint="Shown above the sub-category cards" required maxLength={300} />
          <ImageField
            label="Banner"
            shape="banner"
            value={values.banner}
            onChange={(banner) => set({ banner })}
            error={act.errors.banner?.[0]}
            hint={bannerHint}
            library={library}
            overlay={<BannerPreview title={values.name} trail={`Home / Explore Our Products / ${values.name || "Category"}`} />}
          />
          <div className="flex justify-end gap-2.5 pt-1">
            <button type="button" onClick={() => setOpen(false)} className={buttonStyles.secondary}>
              Cancel
            </button>
            <button type="submit" disabled={act.isPending || !values.banner} className={buttonStyles.primary}>
              {act.isPending ? "Adding…" : "Add category"}
            </button>
          </div>
        </form>
      </Dialog>
    </>
  );
}

export type CategoryFormData = {
  slug: string;
  name: string;
  description: string;
  banner: string;
  hidden: boolean;
  custom: boolean;
  collections: number;
  products: number;
  updated: string | null;
};

export function CategoryForm({ category, canChange, library }: { category: CategoryFormData; canChange: boolean; library: LibraryImage[] }) {
  const router = useRouter();
  const initial = { name: category.name, description: category.description, banner: category.banner, hidden: category.hidden };
  const [form, setForm] = useState(initial);
  const [confirm, setConfirm] = useState(false);
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);
  const act = useCatalog(form.hidden ? "Saved. The category is hidden from the shop" : "Saved. The shop shows the changes now");
  const remove = useCatalog();
  const set = (patch: Partial<typeof form>) => setForm((f) => ({ ...f, ...patch }));

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        act.run({ action: "category_save", slug: category.slug, ...form });
      }}
      className="space-y-6"
    >
      <PageHeader
        breadcrumb={{ label: "Categories", href: "/admin/categories" }}
        title={category.name}
        badge={
          <span className="inline-flex h-7 items-center border border-[#d5dbe3] px-2.5">
            <StatusDot tone={category.hidden ? "grey" : "green"}>{category.hidden ? "Hidden" : "Live"}</StatusDot>
          </span>
        }
        text={`${category.collections} sub-categor${category.collections === 1 ? "y" : "ies"}, ${category.products} product${category.products === 1 ? "" : "s"}${category.updated ? `, ${category.updated}` : ""}`}
        actions={
          <>
            {dirty && <span className="text-xs text-muted">Unsaved changes</span>}
            {dirty && (
              <button type="button" onClick={() => setForm(initial)} className={buttonStyles.secondary}>
                Discard
              </button>
            )}
            <AdminLinkButton href={`/collections/${category.slug}`} icon="eye" external>
              View on the shop
            </AdminLinkButton>
            {canChange && (
              <button type="submit" disabled={act.isPending || !dirty} className={buttonStyles.primary}>
                {act.isPending ? "Saving…" : "Save changes"}
              </button>
            )}
          </>
        }
      />

      <fieldset disabled={!canChange} className="grid min-w-0 grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-6">
          <Card title="Banner" text="The top of the category page, as the shop shows it">
            <ImageField
              label="Banner picture"
              shape="banner"
              value={form.banner}
              onChange={(banner) => set({ banner })}
              error={act.errors.banner?.[0]}
              hint={bannerHint}
              library={library}
              overlay={<BannerPreview title={form.name} trail={`Home / Explore Our Products / ${form.name}`} overlay={!form.banner.includes("ykk-zips")} />}
            />
          </Card>
          <Card title="Category details">
            <div className="grid gap-4">
              <Field label="Name" value={form.name} onChange={(e) => set({ name: e.target.value })} error={act.errors.name?.[0]} maxLength={60} hint="The banner title, the menu and the breadcrumb use it" />
              <TextAreaField label="Short description" rows={3} value={form.description} onChange={(e) => set({ description: e.target.value })} error={act.errors.description?.[0]} maxLength={300} hint="Shown above the sub-category cards and in search results" />
            </div>
          </Card>
        </div>

        <div className="space-y-6">
          <Card title="Visibility">
            <ToggleRow
              label="Show on the website"
              note={form.hidden ? "Hidden: the page, the menu entry and its products are off the shop" : "In the Products menu, with its own page"}
              checked={!form.hidden}
              onChange={(on) => set({ hidden: !on })}
            />
          </Card>
          {category.custom && canChange && (
            <Card title="Delete category" text={category.collections ? "Delete its sub-categories first" : "Takes the category off the shop for good"}>
              {confirm ? (
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => setConfirm(false)} className={buttonStyles.secondary}>
                    Keep
                  </button>
                  <button
                    type="button"
                    disabled={remove.isPending}
                    onClick={() =>
                      remove.run(
                        { action: "category_delete", slug: category.slug },
                        {
                          onSuccess: () => {
                            toast.success(`${category.name} deleted`);
                            router.push("/admin/categories");
                          },
                        },
                      )
                    }
                    className={buttonStyles.danger}
                  >
                    Confirm delete
                  </button>
                </div>
              ) : (
                <button type="button" disabled={category.collections > 0} onClick={() => setConfirm(true)} className={`${buttonStyles.danger} disabled:opacity-50`}>
                  <Icon name="trash" size={16} />
                  Delete category
                </button>
              )}
            </Card>
          )}
        </div>
      </fieldset>
    </form>
  );
}

// --------------------------------------------------------- sub-categories

export type CollectionFormData = {
  slug?: string;
  categorySlug: string;
  name: string;
  description: string;
  image: string;
  banner: string | null;
  hidden: boolean;
  custom: boolean;
  products: number;
};

export function CollectionDialog({
  collection,
  categories,
  library,
  trigger,
}: {
  collection: CollectionFormData;
  categories: { value: string; label: string }[];
  library: LibraryImage[];
  trigger: "add" | "edit";
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const blank = { categorySlug: collection.categorySlug, name: collection.name, description: collection.description, image: collection.image, banner: collection.banner ?? "", hidden: collection.hidden };
  const [values, setValues] = useState(blank);
  const [confirm, setConfirm] = useState(false);
  const act = useCatalog();
  const set = (patch: Partial<typeof values>) => setValues((v) => ({ ...v, ...patch }));
  const editing = !!collection.slug;
  const category = categories.find((c) => c.value === values.categorySlug)?.label ?? "Category";

  const close = () => {
    setOpen(false);
    setConfirm(false);
  };

  return (
    <>
      {trigger === "add" ? (
        <button
          type="button"
          onClick={() => {
            setValues(blank);
            setOpen(true);
          }}
          className={buttonStyles.primary}
        >
          <Icon name="plus" size={16} />
          Add sub-category
        </button>
      ) : (
        <button
          type="button"
          onClick={() => {
            setValues(blank);
            setOpen(true);
          }}
          className="text-xs font-medium text-navy underline decoration-[#9aa6b6] underline-offset-[3px] hover:decoration-navy"
        >
          Edit<span className="sr-only"> {collection.name}</span>
        </button>
      )}
      <Dialog
        open={open}
        onClose={close}
        title={editing ? collection.name : "Add a sub-category"}
        description={editing ? "Its card on the category page and the top of its product list" : `A new card on the ${category} page, with its own product list`}
        className="text-left sm:max-w-[680px]"
      >
        <form
          className="grid gap-4 text-left"
          onSubmit={(e) => {
            e.preventDefault();
            act.run(
              { action: "collection_save", slug: collection.slug, ...values, banner: values.banner || null },
              {
                onSuccess: () => {
                  toast.success(editing ? `${values.name} saved` : `${values.name} added to ${category}`);
                  close();
                  router.refresh();
                },
              },
            );
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Name" value={values.name} onChange={(e) => set({ name: e.target.value })} error={act.errors.name?.[0]} placeholder="Elastic tapes" required maxLength={80} />
            <SelectInput
              label="Category"
              value={values.categorySlug}
              onChange={(e) => set({ categorySlug: e.target.value })}
              options={categories}
              disabled={editing && !collection.custom}
              hint={editing && !collection.custom ? "Comes with the catalogue, so it stays here" : undefined}
              error={act.errors.categorySlug?.[0]}
            />
          </div>
          <Field label="One-line description" value={values.description} onChange={(e) => set({ description: e.target.value })} error={act.errors.description?.[0]} placeholder="Knitted and woven, 10 to 50 mm" required maxLength={160} hint="Under the name on its card" />
          <div className="grid gap-5 sm:grid-cols-[160px_minmax(0,1fr)]">
            <ImageField label="Card picture" shape="card" value={values.image} onChange={(image) => set({ image })} error={act.errors.image?.[0]} library={library} hint="Portrait, 3 by 4" />
            <ImageField
              label="Banner"
              shape="banner"
              optional
              value={values.banner}
              onChange={(banner) => set({ banner })}
              error={act.errors.banner?.[0]}
              library={library}
              hint="At the top of its product list. Leave empty to use the category's banner"
              overlay={<BannerPreview title={values.name} trail={`Home / ${category} / ${values.name || "Sub-category"}`} />}
            />
          </div>
          <ToggleRow label="Show on the website" note={values.hidden ? "Hidden with its products" : "A card on the category page"} checked={!values.hidden} onChange={(on) => set({ hidden: !on })} />
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#eef1f5] pt-4">
            <div>
              {editing && collection.custom && (
                confirm ? (
                  <span className="flex gap-2">
                    <button type="button" onClick={() => setConfirm(false)} className={buttonStyles.secondary}>
                      Keep
                    </button>
                    <button
                      type="button"
                      disabled={act.isPending}
                      onClick={() =>
                        act.run(
                          { action: "collection_delete", slug: collection.slug! },
                          {
                            onSuccess: () => {
                              toast.success(`${collection.name} deleted`);
                              close();
                              router.refresh();
                            },
                          },
                        )
                      }
                      className={buttonStyles.danger}
                    >
                      Confirm delete
                    </button>
                  </span>
                ) : (
                  <button type="button" onClick={() => setConfirm(true)} disabled={collection.products > 0} title={collection.products > 0 ? "Move or delete its products first" : undefined} className={`${buttonStyles.danger} disabled:opacity-50`}>
                    <Icon name="trash" size={16} />
                    Delete
                  </button>
                )
              )}
            </div>
            <div className="flex gap-2.5">
              <button type="button" onClick={close} className={buttonStyles.secondary}>
                Cancel
              </button>
              <button type="submit" disabled={act.isPending || !values.image} className={buttonStyles.primary}>
                {act.isPending ? "Saving…" : editing ? "Save sub-category" : "Add sub-category"}
              </button>
            </div>
          </div>
        </form>
      </Dialog>
    </>
  );
}
