import { randomUUID } from "node:crypto";
import type { NextRequest } from "next/server";
import { contentActionSchema } from "@/lib/forms/admin-schemas";
import { adminWrite, cacheTags, expire } from "@/lib/server/admin";
import { ApiError, handle, json, readJson } from "@/lib/server/security";
import { logActivity, mutateStore } from "@/lib/server/store";

const newId = (prefix: string) => `${prefix}-${randomUUID().slice(0, 8)}`;

// POST /api/admin/content { action, ... }
// Announcement bar, homepage hero, FAQs, posts and discount codes. The
// storefront's content cache expires after each change, so the site shows
// the new copy on the next request; codes apply at checkout straight away.
export async function POST(req: NextRequest) {
  return handle(async () => {
    const { staff } = await adminWrite(req, "content", "content");
    const input = await readJson(req, contentActionSchema, 64 * 1024);
    const now = new Date().toISOString();

    const saved = await mutateStore((data) => {
      const c = data.content;
      switch (input.action) {
        case "announcement_save": {
          const value = { text: input.text, link: { label: input.linkLabel, href: input.linkHref }, active: input.active };
          if (input.id) {
            const a = c.announcements.find((x) => x.id === input.id);
            if (!a) throw new ApiError(404, "not_found", "That announcement no longer exists.");
            Object.assign(a, value);
          } else {
            if (c.announcements.length >= 8) throw new ApiError(422, "too_many", "The bar holds up to 8 messages.");
            c.announcements.push({ id: newId("a"), ...value });
          }
          logActivity(data, staff.name, `updated the announcement bar`);
          return input.id ?? c.announcements[c.announcements.length - 1].id;
        }
        case "announcement_delete":
          c.announcements = c.announcements.filter((a) => a.id !== input.id);
          logActivity(data, staff.name, "removed an announcement");
          return input.id;
        case "hero_save":
          c.hero = { lines: input.lines, intro: input.intro };
          logActivity(data, staff.name, "changed the homepage hero");
          return "hero";
        case "faq_save": {
          const value = { question: input.question, answer: input.answer, category: input.category, published: input.published };
          if (input.id) {
            const f = c.faqs.find((x) => x.id === input.id);
            if (!f) throw new ApiError(404, "not_found", "That question no longer exists.");
            Object.assign(f, value);
            logActivity(data, staff.name, `edited the FAQ ${input.question}`);
            return f.id;
          }
          const id = newId("f");
          c.faqs.push({ id, views: 0, ...value });
          logActivity(data, staff.name, `added the FAQ ${input.question}`);
          return id;
        }
        case "faq_delete":
          c.faqs = c.faqs.filter((f) => f.id !== input.id);
          logActivity(data, staff.name, "deleted an FAQ");
          return input.id;
        case "post_save": {
          if (c.posts.some((p) => p.slug === input.slug && p.id !== input.id)) {
            throw new ApiError(409, "slug_taken", "Another post uses that address.", { slug: ["Already used by another post"] });
          }
          if (input.type === "Buying guide" !== input.slug.startsWith("guides/")) {
            throw new ApiError(422, "slug_type", "Buying guides live under guides/, blog posts under blog/.", { slug: ["Match the address to the type"] });
          }
          const value = { title: input.title, slug: input.slug, type: input.type, status: input.status, excerpt: input.excerpt, body: input.body, updatedAt: now };
          if (input.id) {
            const p = c.posts.find((x) => x.id === input.id);
            if (!p) throw new ApiError(404, "not_found", "That post no longer exists.");
            Object.assign(p, value);
            logActivity(data, staff.name, `${input.status === "live" ? "published" : "saved"} the post ${input.title}`);
            return p.id;
          }
          const id = newId("p");
          c.posts.unshift({ id, author: staff.name, ...value });
          logActivity(data, staff.name, `wrote the post ${input.title}`);
          return id;
        }
        case "post_delete":
          c.posts = c.posts.filter((p) => p.id !== input.id);
          logActivity(data, staff.name, "deleted a post");
          return input.id;
        case "coupon_save": {
          if (input.kind === "percent" && (input.value <= 0 || input.value > 90)) {
            throw new ApiError(422, "value", "Use a percentage from 1 to 90.", { value: ["1 to 90"] });
          }
          if (input.kind === "fixed" && input.value <= 0) throw new ApiError(422, "value", "Enter the amount off.", { value: ["More than £0"] });
          const value = {
            code: input.code,
            kind: input.kind,
            value: input.kind === "free_shipping" ? 0 : input.value,
            minSpend: input.minSpend,
            audience: input.audience,
            description: input.description,
            endsAt: input.endsAt ? new Date(`${input.endsAt}T23:59:59`).toISOString() : null,
            active: input.active,
          };
          const existing = data.coupons.find((x) => x.code === input.code);
          if (input.isNew) {
            if (existing) throw new ApiError(409, "exists", "That code already exists.", { code: ["Already exists"] });
            data.coupons.unshift({ ...value, used: 0 });
            logActivity(data, staff.name, `created the code ${input.code}`);
          } else {
            if (!existing) throw new ApiError(404, "not_found", "That code no longer exists.");
            Object.assign(existing, value);
            logActivity(data, staff.name, `edited the code ${input.code}`);
          }
          return input.code;
        }
        case "coupon_delete":
          data.coupons = data.coupons.filter((x) => x.code !== input.code);
          logActivity(data, staff.name, `deleted the code ${input.code}`);
          return input.code;
      }
    });
    expire(cacheTags.content);
    return json({ ok: true, id: saved });
  });
}
