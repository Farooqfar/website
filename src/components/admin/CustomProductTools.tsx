"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Card, buttonStyles } from "@/components/admin/AdminUI";
import { useAdminAction } from "@/components/admin/AdminForm";
import type { LibraryImage } from "@/components/admin/ImageField";
import { PhotoList } from "@/components/admin/PhotoList";
import Icon from "@/components/ui/Icon";
import type { CatalogAction } from "@/lib/forms/admin-schemas";
import { toast } from "@/lib/ui/toast";

// Extra tools for products added in the admin: change their photos, or
// delete them. Products that come with the catalogue keep their photos
// until the product data arrives from the client.

export function ProductPhotosEditor({ slug, images, library, canChange }: { slug: string; images: string[]; library: LibraryImage[]; canChange: boolean }) {
  const [list, setList] = useState(images);
  const dirty = JSON.stringify(list) !== JSON.stringify(images);
  const act = useAdminAction<CatalogAction>("POST", "/api/admin/catalog", { success: "Photos saved. The shop shows them now" });
  return (
    <Card
      title="Photos"
      text="The first photo is the main one"
      action={
        canChange && dirty ? (
          <span className="flex gap-2">
            <button type="button" onClick={() => setList(images)} className={buttonStyles.secondary}>
              Discard
            </button>
            <button type="button" disabled={act.isPending || !list.length} onClick={() => act.run({ action: "product_images", slug, images: list })} className={buttonStyles.primary}>
              {act.isPending ? "Saving…" : "Save photos"}
            </button>
          </span>
        ) : undefined
      }
    >
      <fieldset disabled={!canChange}>
        <PhotoList value={list} onChange={setList} library={library} error={act.errors.images?.[0]} />
      </fieldset>
    </Card>
  );
}

export function DeleteProductButton({ slug, name }: { slug: string; name: string }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const act = useAdminAction<Record<string, never>>("DELETE", `/api/admin/products/${slug}`, { refresh: false });
  return (
    <Card title="Delete product" text="Takes it off the shop for good. Past orders keep their own copy">
      {confirm ? (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setConfirm(false)} className={buttonStyles.secondary}>
            Keep
          </button>
          <button
            type="button"
            disabled={act.isPending}
            onClick={() =>
              act.run(
                {},
                {
                  onSuccess: () => {
                    toast.success(`${name} deleted`);
                    router.push("/admin/products");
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
        <button type="button" onClick={() => setConfirm(true)} className={buttonStyles.danger}>
          <Icon name="trash" size={16} />
          Delete product
        </button>
      )}
    </Card>
  );
}
