import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { cacheTags } from "@/lib/query/keys";
import { readStore } from "@/lib/server/store";
import type { Announcement, Faq, HomeHeroContent, Post, ShippingZone, StoreSettings } from "@/lib/store/types";

// Read side of the content the admin edits. Each read is cached and tagged,
// and the admin API revalidates the tag after a change, so the storefront
// shows the new copy on the next request.

export type PublicAnnouncement = Pick<Announcement, "id" | "text" | "link">;

export async function getAnnouncements(): Promise<PublicAnnouncement[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.content, cacheTags.settings);
  const { content, settings } = await readStore();
  // Settings > Website > Announcement bar switches the whole bar off
  if (!settings.announcementBar) return [];
  return content.announcements.filter((a) => a.active).map(({ id, text, link }) => ({ id, text, link }));
}

// Store-wide switches the storefront layout reads on every page
export type SiteStatus = { maintenance: boolean; storeName: string; storeEmail: string; showStock: boolean };

export async function getSiteStatus(): Promise<SiteStatus> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.settings);
  const { settings } = await readStore();
  return {
    maintenance: settings.maintenance,
    storeName: settings.storeName,
    storeEmail: settings.storeEmail,
    showStock: settings.showStock,
  };
}

export async function getPost(slug: string): Promise<Post | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.content);
  return (await readStore()).content.posts.find((p) => p.slug === slug && p.status === "live") ?? null;
}

export async function getHomeHero(): Promise<HomeHeroContent> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.content);
  return (await readStore()).content.hero;
}

export async function getFaqs(): Promise<Faq[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.content);
  return (await readStore()).content.faqs.filter((f) => f.published);
}

export async function getPosts(): Promise<Post[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.content);
  return (await readStore()).content.posts.filter((p) => p.status === "live");
}

export type PublicSettings = Pick<StoreSettings, "vatRate" | "minOrderValue" | "retailMinOrderValue" | "payments" | "dispatchCutOff"> & {
  zones: ShippingZone[];
};

export async function getPublicSettings(): Promise<PublicSettings> {
  "use cache";
  cacheLife("hours");
  cacheTag(cacheTags.settings);
  const { settings, shipping } = await readStore();
  return {
    vatRate: settings.vatRate,
    minOrderValue: settings.minOrderValue,
    retailMinOrderValue: settings.retailMinOrderValue,
    payments: settings.payments,
    dispatchCutOff: settings.dispatchCutOff,
    zones: shipping.filter((z) => z.active),
  };
}
