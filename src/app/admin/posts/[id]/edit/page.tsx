// src/app/admin/posts/[id]/edit/page.tsx
import { notFound } from "next/navigation";

import { updatePostAction } from "@/features/posts/server/actions";
import { getPostById } from "@/features/posts/server/query";
import PostForm from "@/features/posts/ui/PostForm";

type Props = { params: Promise<{ id: string }> };

export default async function EditPostPage({ params }: Props) {
  const { id } = await params;
  const post = await getPostById(id);
  if (!post) notFound();

  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold">编辑文章</h1>
      <PostForm action={updatePostAction} post={post} />
    </section>
  );
}
