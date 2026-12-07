// src/features/comments/server/query.ts
import { prisma } from "@/server/db";

export type CommentItem = {
  id: string;
  content: string;
  createdAt: string;
  authorName: string;
  authorImage: string | null;
};

export async function getCommentsBySlug(slug: string): Promise<CommentItem[]> {
  const rows = await prisma.comment.findMany({
    where: { post: { slug } },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      content: true,
      createdAt: true,
      user: { select: { name: true, image: true } },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    content: row.content,
    createdAt: row.createdAt.toISOString(),
    authorName: row.user.name ?? "匿名",
    authorImage: row.user.image,
  }));
}
