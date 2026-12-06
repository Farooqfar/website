import type { Metadata } from "next";
import { Suspense } from "react";
import { PostSkeleton } from "@/components/content/PostArticle";
import { PostDetail, postMetadata, postParams } from "@/lib/content/post-route";

export async function generateStaticParams() {
  return postParams("blog");
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  return postMetadata("blog", (await params).slug);
}

export default function BlogPostPage({ params }: PageProps<"/blog/[slug]">) {
  return (
    <Suspense fallback={<PostSkeleton />}>
      <PostDetail section="blog" params={params} />
    </Suspense>
  );
}
