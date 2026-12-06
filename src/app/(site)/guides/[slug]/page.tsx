import type { Metadata } from "next";
import { Suspense } from "react";
import { PostSkeleton } from "@/components/content/PostArticle";
import { PostDetail, postMetadata, postParams } from "@/lib/content/post-route";

export async function generateStaticParams() {
  return postParams("guides");
}

export async function generateMetadata({ params }: PageProps<"/guides/[slug]">): Promise<Metadata> {
  return postMetadata("guides", (await params).slug);
}

export default function GuidePage({ params }: PageProps<"/guides/[slug]">) {
  return (
    <Suspense fallback={<PostSkeleton />}>
      <PostDetail section="guides" params={params} />
    </Suspense>
  );
}
