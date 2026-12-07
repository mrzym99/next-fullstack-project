// src/features/posts/server/query.ts
import { prisma } from "@/server/db";

import type { PostDetail, PostItem } from "../types";

const listSelect = {
  slug: true,
  title: true,
  excerpt: true,
  createdAt: true,
} as const;

// 前台只读已发布文章
export async function getPosts(): Promise<PostItem[]> {
  const rows = await prisma.post.findMany({
    where: { published: true },
    orderBy: { publishedAt: "desc" },
    select: listSelect,
  });

  return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
}

export async function getPostBySlug(slug: string): Promise<PostDetail | null> {
  const row = await prisma.post.findFirst({
    where: { slug, published: true },
    select: { ...listSelect, content: true },
  });

  return row ? { ...row, createdAt: row.createdAt.toISOString() } : null;
}
