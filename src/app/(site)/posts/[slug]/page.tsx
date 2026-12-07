// src/app/(site)/posts/[slug]/page.tsx
import { notFound } from 'next/navigation'

import { getPostBySlug } from '@/features/posts/server/query'
import { getCommentsBySlug } from '@/features/comments/server/query'
import { getSessionUser } from '@/server/guard'
import CommentList from '@/features/comments/ui/CommentList'
import CommentForm from '@/features/comments/ui/CommentForm'

type Props = { params: Promise<{ slug: string }> }

export default async function PostPage({ params }: Props) {
  const { slug } = await params
  const post = await getPostBySlug(slug)
  if (!post) notFound()

  const [comments, user] = await Promise.all([getCommentsBySlug(slug), getSessionUser()])

  return (
    <article className="mx-auto max-w-2xl">
      <h1 className="text-3xl font-semibold tracking-tight">{post.title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{new Date(post.createdAt).toLocaleDateString('zh-CN')}</p>
      <div className="mt-8 whitespace-pre-wrap leading-7">{post.content}</div>
      <section className="mt-14 flex flex-col gap-6 border-t pt-8">
        <h2 className="text-lg font-semibold">评论</h2>
        {user ? <CommentForm slug={slug} /> : <p className="text-sm text-muted-foreground">登录后可以留言。</p>}
        <CommentList comments={comments} />
      </section>
    </article>
  )
}
