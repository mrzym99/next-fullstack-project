// src/app/(site)/page.tsx
import { getPosts } from "@/features/posts/server/query";
import PostCard from "@/features/posts/ui/PostCard";

export default async function Home() {
  const posts = await getPosts();

  return (
    <div className="flex flex-col gap-10">
      <section className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">写点东西，留点痕迹</h1>
        <p className="text-muted-foreground">一个从零搭起来的 Next.js 站点。</p>
      </section>

      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        {posts.map((post) => (
          <PostCard key={post.slug} post={post} />
        ))}
      </section>
    </div>
  );
}
