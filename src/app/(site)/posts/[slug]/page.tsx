// src/app/(site)/posts/[slug]/page.tsx
import { notFound } from "next/navigation";

import { posts } from "@/features/posts/data";

type Props = {
  params: Promise<{ slug: string }>;
};

export default async function PostPage({ params }: Props) {
  const { slug } = await params;
  const post = posts.find((item) => item.slug === slug);
  if (!post) notFound();

  return (
    <article className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-semibold tracking-tight">{post.title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {new Date(post.createdAt).toLocaleDateString("zh-CN")}
      </p>
      <div className="mt-8 whitespace-pre-wrap leading-7">{post.content}</div>
    </article>
  );
}
