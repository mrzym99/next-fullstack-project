// src/features/posts/schema.ts
import { z } from "zod";

export const postSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(1, "必填")
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "只用小写字母、数字和连字符"),
  title: z.string().trim().min(1, "必填").max(100, "最多 100 字"),
  excerpt: z.string().trim().min(1, "必填").max(120, "最多 120 字"),
  content: z.string().trim().min(1, "正文不能为空"),
  published: z.boolean(),
});

// 编辑表单比新建多一个 id，复用 postSchema 再扩一个字段
export const postEditSchema = postSchema.extend({ id: z.string().min(1, "缺少文章 id") });

export type PostInput = z.infer<typeof postSchema>;
export type PostFieldErrors = Partial<Record<keyof PostInput, string>>;
