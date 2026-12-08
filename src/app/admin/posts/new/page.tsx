// src/app/admin/posts/new/page.tsx
import { createPostAction } from "@/features/posts/server/actions";
import PostForm from "@/features/posts/ui/PostForm";

export default function NewPostPage() {
  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold">新建文章</h1>
      <PostForm action={createPostAction} />
    </section>
  );
}
