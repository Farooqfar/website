import type { Metadata } from "next";
import { notFound } from "next/navigation";
import PostArticle from "@/components/content/PostArticle";
import { getPost, getPosts } from "@/lib/content/service";

// Shared by /guides/[slug] and /blog/[slug]: the address in the admin is
// "guides/your-title" or "blog/your-title".

export async function postParams(section: "guides" | "blog") {
  const slugs = (await getPosts()).filter((p) => p.slug.startsWith(`${section}/`)).map((p) => ({ slug: p.slug.slice(section.length + 1) }));
  // Build needs at least one path; an unknown one renders the 404 page
  return slugs.length ? slugs : [{ slug: "none" }];
}

export async function postMetadata(section: "guides" | "blog", slug: string): Promise<Metadata> {
  const post = await getPost(`${section}/${slug}`);
  if (!post) return {};
  return { title: post.title, description: post.excerpt, alternates: { canonical: `/${post.slug}` }, openGraph: { type: "article" } };
}

export async function PostDetail({ section, params }: { section: "guides" | "blog"; params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await getPost(`${section}/${slug}`);
  if (!post) notFound();
  const more = (await getPosts()).filter((p) => p.id !== post.id).slice(0, 3);
  return <PostArticle post={post} more={more} />;
}
