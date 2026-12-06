"use client";

import { useState, type ReactNode } from "react";
import { buttonStyles } from "@/components/admin/AdminUI";
import { Field, SelectInput, TextAreaField, ToggleRow, useAdminAction } from "@/components/admin/AdminForm";
import Dialog from "@/components/ui/Dialog";
import Icon from "@/components/ui/Icon";
import type { ContentAction } from "@/lib/forms/admin-schemas";
import type { Announcement, Coupon, Faq, HomeHeroContent, Post } from "@/lib/store/types";
import { toast } from "@/lib/ui/toast";

const linkButton = "text-xs font-medium text-navy underline decoration-[#9aa6b6] underline-offset-[3px] hover:decoration-navy";
const useContent = () => useAdminAction<ContentAction>("POST", "/api/admin/content");

function Buttons({ onCancel, pending, label, onDelete }: { onCancel: () => void; pending: boolean; label: string; onDelete?: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5">
      {onDelete ? (
        <button type="button" onClick={onDelete} disabled={pending} className="text-[13px] text-muted hover:text-red-700">
          Delete
        </button>
      ) : (
        <span />
      )}
      <div className="flex gap-2.5">
        <button type="button" onClick={onCancel} className={buttonStyles.secondary}>
          Cancel
        </button>
        <button type="submit" disabled={pending} className={buttonStyles.primary}>
          {pending ? "Saving…" : label}
        </button>
      </div>
    </div>
  );
}

const slugify = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);

// ------------------------------------------------------------------- posts

export function PostEditor({ post, trigger }: { post?: Post; trigger: (open: () => void) => ReactNode }) {
  const blank = { title: "", slug: "", type: "Buying guide" as Post["type"], status: "draft" as Post["status"], excerpt: "", body: "" };
  const [open, setOpen] = useState(false);
  const [v, setV] = useState(blank);
  const [slugEdited, setSlugEdited] = useState(false);
  const act = useContent();
  const start = () => {
    setV(post ? { title: post.title, slug: post.slug, type: post.type, status: post.status, excerpt: post.excerpt, body: post.body } : blank);
    setSlugEdited(!!post);
    setOpen(true);
  };
  const prefix = v.type === "Buying guide" ? "guides/" : "blog/";

  return (
    <>
      {trigger(start)}
      <Dialog open={open} onClose={() => setOpen(false)} title={post ? "Edit post" : "Write a post"} description="Live posts show on the store's Guides page straight away." className="sm:max-w-2xl">
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            act.run(
              { action: "post_save", id: post?.id, ...v },
              {
                onSuccess: () => {
                  toast.success(v.status === "live" ? "Published on the store" : "Post saved");
                  setOpen(false);
                },
              },
            );
          }}
        >
          <Field
            label="Title"
            value={v.title}
            onChange={(e) => {
              const title = e.target.value;
              setV((x) => ({ ...x, title, slug: slugEdited ? x.slug : `${prefix}${slugify(title)}` }));
            }}
            error={act.errors.title?.[0]}
            required
          />
          <div className="grid gap-4 sm:grid-cols-3">
            <SelectInput
              label="Type"
              value={v.type}
              onChange={(e) => {
                const type = e.target.value as Post["type"];
                const next = type === "Buying guide" ? "guides/" : "blog/";
                setV((x) => ({ ...x, type, slug: x.slug.replace(/^(guides|blog)\//, next) }));
              }}
              options={[
                { value: "Buying guide", label: "Buying guide" },
                { value: "Blog post", label: "Blog post" },
              ]}
            />
            <SelectInput
              label="Status"
              value={v.status}
              onChange={(e) => setV((x) => ({ ...x, status: e.target.value as Post["status"] }))}
              options={[
                { value: "draft", label: "Draft" },
                { value: "live", label: "Live" },
                { value: "scheduled", label: "Scheduled" },
              ]}
            />
            <Field
              label="Address"
              value={v.slug}
              onChange={(e) => {
                setSlugEdited(true);
                setV((x) => ({ ...x, slug: e.target.value }));
              }}
              error={act.errors.slug?.[0]}
            />
          </div>
          <TextAreaField label="Summary" rows={2} value={v.excerpt} onChange={(e) => setV((x) => ({ ...x, excerpt: e.target.value }))} error={act.errors.excerpt?.[0]} hint="Shown in lists and search results" />
          <TextAreaField label="Body" rows={10} value={v.body} onChange={(e) => setV((x) => ({ ...x, body: e.target.value }))} error={act.errors.body?.[0]} hint="Leave a blank line between paragraphs. A line starting with ## becomes a heading." />
          <Buttons
            onCancel={() => setOpen(false)}
            pending={act.isPending}
            label={v.status === "live" ? "Publish" : "Save post"}
            onDelete={
              post
                ? () =>
                    act.run(
                      { action: "post_delete", id: post.id },
                      {
                        onSuccess: () => {
                          toast.success("Post deleted");
                          setOpen(false);
                        },
                      },
                    )
                : undefined
            }
          />
        </form>
      </Dialog>
    </>
  );
}

export function WritePostButton() {
  return (
    <PostEditor
      trigger={(open) => (
        <button type="button" onClick={open} className={buttonStyles.primary}>
          <Icon name="pen" size={16} />
          Write a post
        </button>
      )}
    />
  );
}

export function EditPostLink({ post }: { post: Post }) {
  return (
    <PostEditor
      post={post}
      trigger={(open) => (
        <button type="button" onClick={open} className={linkButton}>
          Edit
        </button>
      )}
    />
  );
}

// ----------------------------------------------------------------- coupons

const toDate = (iso: string | null) => (iso ? iso.slice(0, 10) : "");

export function CouponEditor({ coupon, trigger }: { coupon?: Coupon; trigger: (open: () => void) => ReactNode }) {
  const blank = { code: "", kind: "percent" as Coupon["kind"], value: "10", minSpend: "0", audience: "everyone" as Coupon["audience"], description: "", endsAt: "", active: true };
  const [open, setOpen] = useState(false);
  const [v, setV] = useState(blank);
  const act = useContent();
  const start = () => {
    setV(
      coupon
        ? { code: coupon.code, kind: coupon.kind, value: String(coupon.value), minSpend: String(coupon.minSpend), audience: coupon.audience, description: coupon.description, endsAt: toDate(coupon.endsAt), active: coupon.active }
        : blank,
    );
    setOpen(true);
  };

  return (
    <>
      {trigger(start)}
      <Dialog open={open} onClose={() => setOpen(false)} title={coupon ? `Edit ${coupon.code}` : "New coupon"} description="Customers enter the code at checkout. Changes apply to the next basket.">
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            act.run(
              { action: "coupon_save", isNew: !coupon, ...v, value: Number(v.value) || 0, minSpend: Number(v.minSpend) || 0 },
              {
                onSuccess: () => {
                  toast.success(coupon ? "Coupon saved" : `${v.code.toUpperCase()} is ready to use at checkout`);
                  setOpen(false);
                },
              },
            );
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Code" value={v.code} onChange={(e) => setV((x) => ({ ...x, code: e.target.value.toUpperCase() }))} disabled={!!coupon} error={act.errors.code?.[0]} required />
            <SelectInput
              label="Discount"
              value={v.kind}
              onChange={(e) => setV((x) => ({ ...x, kind: e.target.value as Coupon["kind"] }))}
              options={[
                { value: "percent", label: "Percentage off" },
                { value: "fixed", label: "Amount off" },
                { value: "free_shipping", label: "Free UK delivery" },
              ]}
            />
            {v.kind !== "free_shipping" && (
              <Field
                label={v.kind === "percent" ? "Percentage" : "Amount, ex VAT"}
                prefix={v.kind === "fixed" ? "£" : undefined}
                suffix={v.kind === "percent" ? "%" : undefined}
                inputMode="decimal"
                value={v.value}
                onChange={(e) => setV((x) => ({ ...x, value: e.target.value }))}
                error={act.errors.value?.[0]}
              />
            )}
            <Field label="Minimum spend, ex VAT" prefix="£" inputMode="decimal" value={v.minSpend} onChange={(e) => setV((x) => ({ ...x, minSpend: e.target.value }))} error={act.errors.minSpend?.[0]} />
            <SelectInput
              label="Who can use it"
              value={v.audience}
              onChange={(e) => setV((x) => ({ ...x, audience: e.target.value as Coupon["audience"] }))}
              options={[
                { value: "everyone", label: "Everyone" },
                { value: "retail", label: "Retail shoppers" },
                { value: "trade", label: "Trade accounts" },
                { value: "new", label: "New customers" },
              ]}
            />
            <Field label="Ends" type="date" value={v.endsAt} onChange={(e) => setV((x) => ({ ...x, endsAt: e.target.value }))} hint="Leave empty for no end date" error={act.errors.endsAt?.[0]} />
          </div>
          <Field label="Description" value={v.description} onChange={(e) => setV((x) => ({ ...x, description: e.target.value }))} placeholder="10% off first order" error={act.errors.description?.[0]} />
          <ToggleRow label="Active" note="Switch off to stop the code working without deleting it" checked={v.active} onChange={(active) => setV((x) => ({ ...x, active }))} />
          <Buttons
            onCancel={() => setOpen(false)}
            pending={act.isPending}
            label={coupon ? "Save coupon" : "Create coupon"}
            onDelete={
              coupon
                ? () =>
                    act.run(
                      { action: "coupon_delete", code: coupon.code },
                      {
                        onSuccess: () => {
                          toast.success(`${coupon.code} deleted`);
                          setOpen(false);
                        },
                      },
                    )
                : undefined
            }
          />
        </form>
      </Dialog>
    </>
  );
}

export function NewCouponButton() {
  return (
    <CouponEditor
      trigger={(open) => (
        <button type="button" onClick={open} className={buttonStyles.secondary}>
          <Icon name="ticket" size={16} />
          New coupon
        </button>
      )}
    />
  );
}

export function EditCouponLink({ coupon }: { coupon: Coupon }) {
  return (
    <CouponEditor
      coupon={coupon}
      trigger={(open) => (
        <button type="button" onClick={open} className={linkButton}>
          Edit
        </button>
      )}
    />
  );
}

// -------------------------------------------------------------------- FAQs

export function FaqEditor({ faq, categories, trigger }: { faq?: Faq; categories: string[]; trigger: (open: () => void) => ReactNode }) {
  const blank = { question: "", answer: "", category: categories[0] ?? "Ordering", published: true };
  const [open, setOpen] = useState(false);
  const [v, setV] = useState(blank);
  const act = useContent();
  return (
    <>
      {trigger(() => {
        setV(faq ? { question: faq.question, answer: faq.answer, category: faq.category, published: faq.published } : blank);
        setOpen(true);
      })}
      <Dialog open={open} onClose={() => setOpen(false)} title={faq ? "Edit question" : "Add question"} description="Published questions show on the FAQs page. The AI assistants answer from them too.">
        <form
          className="grid gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            act.run(
              { action: "faq_save", id: faq?.id, ...v },
              {
                onSuccess: () => {
                  toast.success(v.published ? "Saved. The FAQs page shows it now." : "Saved as hidden");
                  setOpen(false);
                },
              },
            );
          }}
        >
          <Field label="Question" value={v.question} onChange={(e) => setV((x) => ({ ...x, question: e.target.value }))} error={act.errors.question?.[0]} required />
          <TextAreaField label="Answer" rows={5} value={v.answer} onChange={(e) => setV((x) => ({ ...x, answer: e.target.value }))} error={act.errors.answer?.[0]} />
          <Field label="Category" value={v.category} onChange={(e) => setV((x) => ({ ...x, category: e.target.value }))} list="faq-categories" error={act.errors.category?.[0]} />
          <datalist id="faq-categories">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <ToggleRow label="Published" note="Hidden questions stay here for later" checked={v.published} onChange={(published) => setV((x) => ({ ...x, published }))} />
          <Buttons
            onCancel={() => setOpen(false)}
            pending={act.isPending}
            label="Save question"
            onDelete={
              faq
                ? () =>
                    act.run(
                      { action: "faq_delete", id: faq.id },
                      {
                        onSuccess: () => {
                          toast.success("Question deleted");
                          setOpen(false);
                        },
                      },
                    )
                : undefined
            }
          />
        </form>
      </Dialog>
    </>
  );
}

export function AddFaqButton({ categories }: { categories: string[] }) {
  return (
    <FaqEditor
      categories={categories}
      trigger={(open) => (
        <button type="button" onClick={open} className={buttonStyles.small}>
          <Icon name="plus" size={14} />
          Add question
        </button>
      )}
    />
  );
}

export function EditFaqLink({ faq, categories }: { faq: Faq; categories: string[] }) {
  return (
    <FaqEditor
      faq={faq}
      categories={categories}
      trigger={(open) => (
        <button type="button" onClick={open} className={linkButton}>
          Edit
        </button>
      )}
    />
  );
}

// ------------------------------------------------------- announcement bar

export function AnnouncementEditor({ items, barOn, canChange }: { items: Announcement[]; barOn: boolean; canChange: boolean }) {
  const [editing, setEditing] = useState<{ id?: string; text: string; linkLabel: string; linkHref: string; active: boolean } | null>(null);
  const act = useContent();
  const toggle = (a: Announcement, active: boolean) =>
    act.run({ action: "announcement_save", id: a.id, text: a.text, linkLabel: a.link.label, linkHref: a.link.href, active }, { onSuccess: () => toast.success(active ? "Showing in the bar" : "Hidden from the bar") });

  return (
    <div>
      {!barOn && (
        <p className="mb-4 flex items-start gap-2 border border-[#f3d2bd] bg-[#fff8f3] px-4 py-3 text-xs/5 text-ink">
          <Icon name="info" size={14} className="mt-0.5 text-[#c2410c]" />
          The whole bar is switched off in Settings, so none of these show right now.
        </p>
      )}
      <ul className="divide-y divide-[#eef1f5] border-y border-[#eef1f5]">
        {items.map((a) => (
          <li key={a.id} className="flex flex-wrap items-center justify-between gap-4 py-3">
            <div className="min-w-0">
              <p className={`text-[13px]/5 ${a.active ? "text-ink" : "text-muted"}`}>{a.text}</p>
              <p className="text-xs text-muted">
                {a.link.label}, {a.link.href}
              </p>
            </div>
            {canChange && (
              <div className="flex items-center gap-4">
                <button type="button" onClick={() => setEditing({ id: a.id, text: a.text, linkLabel: a.link.label, linkHref: a.link.href, active: a.active })} className={linkButton}>
                  Edit
                </button>
                <ToggleSwitch checked={a.active} label={`Show “${a.text}”`} onChange={(v) => toggle(a, v)} disabled={act.isPending} />
              </div>
            )}
          </li>
        ))}
      </ul>
      {canChange && items.length < 8 && (
        <button type="button" onClick={() => setEditing({ text: "", linkLabel: "", linkHref: "/", active: true })} className="mt-4 inline-flex items-center gap-2 text-[13px] font-medium text-navy hover:underline">
          <Icon name="plus" size={16} />
          Add message
        </button>
      )}
      <Dialog open={!!editing} onClose={() => setEditing(null)} title={editing?.id ? "Edit message" : "Add message"} description="Messages rotate in the bar above the header on every page.">
        {editing && (
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              act.run(
                { action: "announcement_save", ...editing },
                {
                  onSuccess: () => {
                    toast.success("Announcement bar updated");
                    setEditing(null);
                  },
                },
              );
            }}
          >
            <Field label="Message" value={editing.text} onChange={(e) => setEditing((x) => x && { ...x, text: e.target.value })} maxLength={120} error={act.errors.text?.[0]} required />
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Link text" value={editing.linkLabel} onChange={(e) => setEditing((x) => x && { ...x, linkLabel: e.target.value })} error={act.errors.linkLabel?.[0]} />
              <Field label="Link to" value={editing.linkHref} onChange={(e) => setEditing((x) => x && { ...x, linkHref: e.target.value })} error={act.errors.linkHref?.[0]} hint="A page on this site, like /trade-account" />
            </div>
            <Buttons
              onCancel={() => setEditing(null)}
              pending={act.isPending}
              label="Save message"
              onDelete={
                editing.id
                  ? () =>
                      act.run(
                        { action: "announcement_delete", id: editing.id! },
                        {
                          onSuccess: () => {
                            toast.success("Message removed");
                            setEditing(null);
                          },
                        },
                      )
                  : undefined
              }
            />
          </form>
        )}
      </Dialog>
    </div>
  );
}

function ToggleSwitch(props: { checked: boolean; label: string; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={props.checked}
      aria-label={props.label}
      disabled={props.disabled}
      onClick={() => props.onChange(!props.checked)}
      className={`relative inline-flex h-[18px] w-8 shrink-0 items-center border p-[2px] transition-colors duration-200 disabled:opacity-50 ${props.checked ? "border-navy bg-navy" : "border-[#cfd6df] bg-[#e7ebf0]"}`}
    >
      <span aria-hidden="true" className={`block h-3 w-3.5 bg-white transition-transform duration-200 ${props.checked ? "translate-x-3.5" : ""}`} />
    </button>
  );
}

// ------------------------------------------------------------ homepage hero

export function HeroEditor({ hero, canChange }: { hero: HomeHeroContent; canChange: boolean }) {
  const [v, setV] = useState(hero);
  const act = useContent();
  const dirty = JSON.stringify(v) !== JSON.stringify(hero);
  return (
    <form
      className="grid gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        act.run({ action: "hero_save", lines: v.lines, intro: v.intro }, { onSuccess: () => toast.success("Homepage hero updated") });
      }}
    >
      <fieldset disabled={!canChange} className="contents">
        <div className="grid gap-4 sm:grid-cols-3">
          {v.lines.map((line, i) => (
            <Field
              key={i}
              label={`Headline line ${i + 1}`}
              value={line}
              maxLength={40}
              onChange={(e) => setV((x) => ({ ...x, lines: x.lines.map((l, j) => (j === i ? e.target.value : l)) as [string, string, string] }))}
              error={act.errors[`lines.${i}`]?.[0] ?? (i === 0 ? act.errors.lines?.[0] : undefined)}
            />
          ))}
        </div>
        <TextAreaField label="Introduction" rows={3} value={v.intro} onChange={(e) => setV((x) => ({ ...x, intro: e.target.value }))} error={act.errors.intro?.[0]} />
      </fieldset>
      {canChange && (
        <div className="flex justify-end gap-2.5">
          {dirty && (
            <button type="button" onClick={() => setV(hero)} className={buttonStyles.secondary}>
              Discard
            </button>
          )}
          <button type="submit" disabled={!dirty || act.isPending} className={buttonStyles.primary}>
            {act.isPending ? "Saving…" : "Save hero"}
          </button>
        </div>
      )}
    </form>
  );
}
