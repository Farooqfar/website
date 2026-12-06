import type { Metadata } from "next";
import PageHero from "@/components/shop/PageHero";
import { PostCard } from "@/components/content/PostArticle";
import Reveal from "@/components/motion/Reveal";
import { getPosts } from "@/lib/content/service";

export const metadata: Metadata = {
  title: "Guides and news",
  description: "Buying guides for zips, threads and trims, and news from A&N Trimmings.",
  alternates: { canonical: "/guides" },
};

// Every live post from the admin, newest first: buying guides, then news
export default async function GuidesPage() {
  const posts = [...(await getPosts())].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const sections = [
    { title: "Buying guides", text: "Choosing the right zip, thread or trim for the job", items: posts.filter((p) => p.type === "Buying guide") },
    { title: "News", text: "Dispatch dates, new ranges and what we are working on", items: posts.filter((p) => p.type === "Blog post") },
  ].filter((s) => s.items.length);

  return (
    <main id="main" className="flex-1">
      <PageHero eyebrow="Learn and plan" title="Guides and news" banner="/images/home/range-coil.webp" overlay breadcrumbs={[{ label: "Home", href: "/" }, { label: "Guides and news" }]} />
      <div className="mx-auto max-w-site space-y-16 px-4 py-16 md:px-8 lg:py-24 xl:px-gutter">
        {sections.length ? (
          sections.map((s) => (
            <section key={s.title} aria-labelledby={`${s.title}-title`}>
              <h2 id={`${s.title}-title`} className="text-[30px]/[1.2] font-light text-navy">
                {s.title}
              </h2>
              <p className="mt-2 text-[15px]/7 font-light text-body">{s.text}</p>
              <Reveal as="ul" className="mt-8 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                {s.items.map((p) => (
                  <li key={p.id} data-reveal>
                    <PostCard post={p} />
                  </li>
                ))}
              </Reveal>
            </section>
          ))
        ) : (
          <p className="text-[15px]/7 font-light text-body">Guides will appear here soon.</p>
        )}
      </div>
    </main>
  );
}
