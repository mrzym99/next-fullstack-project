// src/features/posts/server/actions.ts
"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { postEditSchema, postSchema, type PostFieldErrors } from "@/features/posts/schema";
import { prisma } from "@/server/db";
import { getAdminUser } from "@/server/guard";

export type PostState = {
  error?: string;
  fieldErrors?: PostFieldErrors;
};

// zod 的 issues 是数组，可能有同字段多条；每个字段只取第一条就够
function toFieldErrors(issues: { path: PropertyKey[]; message: string }[]): PostFieldErrors {
  const fieldErrors: PostFieldErrors = {};
  for (const issue of issues) {
    const key = issue.path[0] as keyof PostFieldErrors;
    if (key) fieldErrors[key] ??= issue.message;
  }
  return fieldErrors;
}

// 写完让前台首页、详情、后台列表都拿到新数据
function revalidatePosts(slug: string) {
  revalidatePath("/");
  revalidatePath(`/posts/${slug}`);
  revalidatePath("/admin/posts");
}

export async function createPostAction(input: unknown): Promise<PostState> {
  if (!(await getAdminUser())) return { error: "需要管理员权限" };

  const parsed = postSchema.safeParse(input);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error.issues) };

  const data = parsed.data;
  try {
    await prisma.post.create({
      data: {
        ...data,
        publishedAt: data.published ? new Date() : null,
      },
    });
  } catch (error) {
    // P2002 = 唯一约束冲突，slug 撞了。这是预期错误，翻译成字段提示
    if ((error as { code?: string }).code === "P2002") {
      return { fieldErrors: { slug: "这个 slug 已被占用" } };
    }
    console.error("[createPost]", error);
    return { error: "保存失败，请稍后再试" };
  }

  revalidatePosts(data.slug);
  redirect("/admin/posts");
}

export async function updatePostAction(input: unknown): Promise<PostState> {
  if (!(await getAdminUser())) return { error: "需要管理员权限" };

  const parsed = postEditSchema.safeParse(input);
  if (!parsed.success) return { fieldErrors: toFieldErrors(parsed.error.issues) };

  const { id, ...data } = parsed.data;
  const old = await prisma.post.findUnique({ where: { id }, select: { slug: true, publishedAt: true } });
  if (!old) return { error: "文章不存在，可能已被删除" };

  try {
    await prisma.post.update({
      where: { id },
      data: {
        ...data,
        // 首次发布才记时间；改回草稿再发布，保留最初的时间
        publishedAt: data.published ? (old.publishedAt ?? new Date()) : old.publishedAt,
      },
    });
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") {
      return { fieldErrors: { slug: "这个 slug 已被占用" } };
    }
    console.error("[updatePost]", error);
    return { error: "保存失败，请稍后再试" };
  }

  revalidatePosts(old.slug); // slug 改了的话，旧地址的缓存也要失效
  revalidatePosts(data.slug);
  redirect("/admin/posts");
}

export async function deletePostAction(input: unknown): Promise<PostState> {
  if (!(await getAdminUser())) return { error: "需要管理员权限" };

  const id = (input as { id?: unknown }).id;
  if (typeof id !== "string" || !id) return { error: "缺少文章 id" };

  try {
    // delete 返回被删的行，顺便拿 slug 去失效缓存
    const deleted = await prisma.post.delete({ where: { id } });
    revalidatePosts(deleted.slug);
    return {};
  } catch (error) {
    if ((error as { code?: string }).code === "P2025") {
      return { error: "文章不存在，可能已被删除" };
    }
    console.error("[deletePost]", error);
    return { error: "删除失败，请稍后再试" };
  }
}
