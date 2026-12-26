import Link from "next/link";
import { BLOG_POSTS } from "@/lib/catalog-data";
import { Clock } from "lucide-react";

export default function BlogPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-xs font-bold uppercase tracking-widest text-[#dc4c5e]">
          CrossLab Journal
        </p>
        <h1 className="mt-2 font-serif text-4xl font-bold text-[#2b1416]">
          Guides, Tips &amp; Stitching Stories
        </h1>
        <p className="mt-2 text-sm text-[#6b4f4d]">
          Practical tutorials to help every cross-stitcher choose fabrics, frame hoops cleanly, and stitch with confidence.
        </p>
      </div>

      <div className="space-y-8">
        {BLOG_POSTS.map((post) => (
          <article
            key={post.slug}
            className="grid grid-cols-1 overflow-hidden rounded-3xl border border-[#ece0d3] bg-[#fffdfb] shadow-xs md:grid-cols-12"
          >
            <div className="h-60 md:col-span-5 md:h-auto">
              <img
                src={post.image}
                alt={post.title}
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-col justify-center p-6 sm:p-8 md:col-span-7">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="rounded-full bg-[#fbe6e8] px-3 py-1 font-bold text-[#4e161e]">
                  {post.category}
                </span>
                <span className="inline-flex items-center gap-1 text-[#745b59]">
                  <Clock className="h-3.5 w-3.5" />
                  {post.readTime}
                </span>
                <span className="text-[#8f7470]">{post.date}</span>
              </div>
              <h2 className="mt-3 font-serif text-2xl font-bold text-[#2b1416]">{post.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-[#5c4341]">{post.excerpt}</p>
              <div className="mt-4 space-y-2 border-t border-[#f3e8dd] pt-4 text-sm leading-relaxed text-[#6b4f4d]">
                {post.body.map((para, i) => (
                  <p key={i}>{para}</p>
                ))}
              </div>
              <div className="mt-5">
                <Link
                  href="/patterns"
                  className="text-xs font-bold text-[#dc4c5e] hover:underline"
                >
                  Shop patterns mentioned in this guide →
                </Link>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
