// src/app/api/posts/[slug]/comments/route.ts
import { NextResponse } from "next/server";

import { handle } from "@/server/api";
import { commentSchema } from "@/features/comments/schema";
import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/guard";
import { Errors } from "@/server/errors";

export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "请先登录" }, { status: 401 });

  const body: unknown = await request.json().catch(() => null);
  if (body === null) return NextResponse.json({ error: "请求体不是合法 JSON" }, { status: 400 });

  const parsed = commentSchema.safeParse({ ...(body as object), slug });
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "参数不合法" },
      { status: 400 },
    );
  }

  return handle(async () => {
    const post = await prisma.post.findFirst({
      where: { slug: parsed.data.slug, published: true },
      select: { id: true },
    });
    if (!post) throw Errors.notFound("文章不存在");

    return prisma.comment.create({
      data: { postId: post.id, userId: user.id, content: parsed.data.content },
    });
  });
}
