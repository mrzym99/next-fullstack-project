// src/features/posts/server/query.ts（完整文件：前两个函数是第 5 章写的，原样保留；后台部分追加在末尾）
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

// —— 以下是后台用的：不筛 published，多要 id/updatedAt ——
export type AdminPostItem = {
  id: string;
  slug: string;
  title: string;
  published: boolean;
  updatedAt: string;
};

export async function getAdminPosts(): Promise<AdminPostItem[]> {
  const rows = await prisma.post.findMany({
    orderBy: { updatedAt: "desc" },
    select: { id: true, slug: true, title: true, published: true, updatedAt: true },
  });
  return rows.map((row) => ({ ...row, updatedAt: row.updatedAt.toISOString() }));
}

// 编辑页按 id 取整行（后台不筛 published）
export async function getPostById(id: string) {
  return prisma.post.findUnique({
    where: { id },
    select: { id: true, slug: true, title: true, excerpt: true, content: true, published: true },
  });
}
