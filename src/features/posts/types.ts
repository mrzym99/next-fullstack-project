// src/features/posts/types.ts
export type PostItem = {
  slug: string
  title: string
  excerpt: string
  createdAt: string // ISO 字符串；数据库里是 Date，查询层负责转换
}

export type PostDetail = PostItem & { content: string }
