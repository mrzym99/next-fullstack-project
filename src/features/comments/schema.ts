// src/features/comments/schema.ts
import { z } from "zod";

export const commentSchema = z.object({
  slug: z.string().min(1),
  content: z.string().trim().min(2, "至少 2 个字").max(500, "最多 500 字"),
});

export type CommentFieldErrors = Partial<Record<"slug" | "content", string>>;
