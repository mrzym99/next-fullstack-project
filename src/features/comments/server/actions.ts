// src/features/comments/server/actions.ts
"use server";

import { after } from "next/server";
import { revalidatePath } from "next/cache";

import { sendMail } from "@/server/mail";
import { getSessionUser } from "@/server/guard";
import { prisma } from "@/server/db";
import { commentSchema, type CommentFieldErrors } from "@/features/comments/schema";

export type CommentState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: CommentFieldErrors;
};

export async function createCommentAction(_prev: CommentState, formData: FormData): Promise<CommentState> {
  // 1. 鉴权：不信页面，自己查
  const user = await getSessionUser();
  if (!user) return { error: "请先登录" };

  // 2. 校验：只使用 safeParse 之后的数据
  const parsed = commentSchema.safeParse({
    slug: formData.get("slug"),
    content: formData.get("content"),
  });
  if (!parsed.success) {
    const fieldErrors: CommentFieldErrors = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (key === "slug" || key === "content") fieldErrors[key] ??= issue.message;
    }
    return { fieldErrors };
  }

  // 3. 业务存在性：草稿不能被评论
  const post = await prisma.post.findFirst({
    where: { slug: parsed.data.slug, published: true },
    select: { id: true, title: true },
  });
  if (!post) return { error: "文章不存在" };
  // 4. 意外错误：记日志，给用户一句人话
  try {
    await prisma.comment.create({
      data: { postId: post.id, userId: user.id, content: parsed.data.content },
    });
  } catch (error) {
    console.error("[createComment]", error);
    return { error: "发送失败，请稍后再试" };
  }

  // 5. 让缓存里的这一页失效，页面立刻能读到新评论
  revalidatePath(`/posts/${parsed.data.slug}`);

  // ── 邮件通知（副作用）──
  after(async () => {
    try {
      const to = process.env.MAIL_TO;
      if (!to) return;

      const url = `${process.env.SITE_URL ?? "http://localhost:3000"}/posts/${parsed.data.slug}`;

      await sendMail({
        to,
        subject: `新评论 · ${post.title}`,
        text: `${user.name ?? "匿名"} 评论了《${post.title}》：\n\n${parsed.data.content}\n\n${url}`,
      });
    } catch (error) {
      console.error("[mail] 新评论通知失败", error);
    }
  });

  return { ok: true };
}
