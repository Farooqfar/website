import Link from "next/link";
import Breadcrumbs from "@/components/ui/Breadcrumbs";
import Button from "@/components/ui/Button";
import Container from "@/components/ui/Container";
import { formatDate } from "@/lib/format";
import type { Post } from "@/lib/store/types";

// A buying guide or blog post from the admin (Content > Blog and guides).
// The body is plain text: a blank line starts a new paragraph, and a line
// starting with "## " becomes a subheading.
function Body({ text }: { text: string }) {
  const blocks = text
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean);
  return (
    <div className="space-y-5">
      {blocks.map((b, i) =>
        b.startsWith("## ") ? (
          <h2 key={i} className="pt-4 text-2xl/[1.3] font-light text-navy">
            {b.slice(3)}
          </h2>
        ) : (
          <p key={i} className="text-[17px]/8 font-light whitespace-pre-line text-body">
            {b}
          </p>
        ),
      )}
    </div>
  );
}

export function PostCard({ post }: { post: Post }) {
  return (
    <article className="group relative flex h-full flex-col border border-[#e2e6ec] bg-white p-6 transition-[border-color,transform] duration-300 hover:-translate-y-0.5 hover:border-navy">
      <p className="text-xs/4 text-muted">
        {post.type}, {formatDate(post.updatedAt)}
      </p>
      <h3 className="mt-3 text-xl/[1.35] font-light text-navy">
        <Link href={`/${post.slug}`} className="after:absolute after:inset-0">
          {post.title}
        </Link>
      </h3>
      <p className="mt-2 flex-1 text-[15px]/7 font-light text-body">{post.excerpt}</p>
      <span className="link-draw mt-5 self-start text-sm font-medium text-navy">Read {post.type === "Buying guide" ? "the guide" : "the post"}</span>
    </article>
  );
}

export default function PostArticle({ post, more }: { post: Post; more: Post[] }) {
  return (
    <main id="main" tabIndex={-1} className="flex-1 outline-none">
      <Container className="pt-6 pb-16 lg:pt-8 lg:pb-24">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Guides and news", href: "/guides" }, { label: post.title }]} className="text-sm" />

        <article className="mx-auto mt-10 max-w-[720px] lg:mt-16">
          <header className="border-b border-[#e2e6ec] pb-8">
            <p className="text-sm text-muted">
              {post.type} by {post.author}, updated {formatDate(post.updatedAt)}
            </p>
            <h1 className="mt-3 text-[34px]/[1.2] font-light text-navy sm:text-[44px]/[1.15]">{post.title}</h1>
            <p className="mt-5 text-lg/8 font-light text-body">{post.excerpt}</p>
          </header>
          <div className="pt-8">
            {post.body.trim() ? (
              <Body text={post.body} />
            ) : (
              <div className="bg-[#f1f5f9] px-6 py-8">
                <p className="text-[17px]/8 font-light text-body">The full {post.type === "Buying guide" ? "guide" : "post"} is on its way. Our team can answer your questions in the meantime.</p>
                <Button href="/contact" size="md" className="mt-5">
                  Contact us
                </Button>
              </div>
            )}
          </div>
        </article>

        {more.length > 0 && (
          <section aria-labelledby="more-title" className="mt-20 border-t border-[#e2e6ec] pt-12 lg:mt-28">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="more-title" className="text-[30px]/[1.2] font-light text-navy">
                More guides and news
              </h2>
              <Link href="/guides" className="link-draw text-[15px] font-medium text-navy">
                See all
              </Link>
            </div>
            <ul className="mt-8 grid gap-5 md:grid-cols-3">
              {more.map((p) => (
                <li key={p.id}>
                  <PostCard post={p} />
                </li>
              ))}
            </ul>
          </section>
        )}
      </Container>
    </main>
  );
}

export function PostSkeleton() {
  return (
    <main id="main" className="flex-1">
      <Container className="pt-6 pb-16 lg:pt-8 lg:pb-24">
        <div className="h-5 w-64 animate-pulse bg-gray-100" />
        <div className="mx-auto mt-16 max-w-[720px] space-y-4">
          <div className="h-4 w-48 animate-pulse bg-gray-100" />
          <div className="h-12 w-full animate-pulse bg-gray-100" />
          <div className="h-24 w-full animate-pulse bg-gray-100" />
        </div>
      </Container>
    </main>
  );
}
