// src/features/posts/ui/PostForm.tsx
'use client'

import { FieldGroup } from '@/components/ui/field'
import { useAppForm } from '@/lib/form'

import { postSchema } from '../schema'
import type { PostState } from '../server/actions'

type PostFormValues = {
  slug: string
  title: string
  excerpt: string
  content: string
  published: boolean
}

export default function PostForm({
  action,
  post,
}: {
  action: (input: unknown) => Promise<PostState>
  post?: PostFormValues & { id: string }
}) {
  const form = useAppForm({
    defaultValues: {
      slug: post?.slug ?? '',
      title: post?.title ?? '',
      excerpt: post?.excerpt ?? '',
      content: post?.content ?? '',
      published: post?.published ?? false,
    },
    validators: {
      // 输入时就用同一份 schema 校验，错误文案直接显示在字段下面
      onChange: postSchema,
      // 提交时交给 Server Action 再校验一遍；返回的错误挂到对应字段下，整表错误显示在按钮上方
      onSubmitAsync: async ({ value }) => {
        const result = await action(post ? { ...value, id: post.id } : value)
        if (result.error || result.fieldErrors) return { form: result.error, fields: result.fieldErrors }
      },
    },
  })

  return (
    <form
      noValidate
      className="max-w-2xl"
      onSubmit={(e) => {
        e.preventDefault()
        form.handleSubmit()
      }}
    >
      <form.AppForm>
        <FieldGroup className="gap-6">
          <form.AppField name="title">{(field) => <field.TextField label="标题" />}</form.AppField>
          <form.AppField name="slug">{(field) => <field.TextField label="slug（URL 里的名字）" />}</form.AppField>
          <form.AppField name="excerpt">{(field) => <field.TextField label="摘要" />}</form.AppField>
          <form.AppField name="content">{(field) => <field.TextareaField label="正文" rows={12} />}</form.AppField>
          <form.AppField name="published">
            {(field) => <field.CheckboxField label="发布" description="不勾就是草稿，前台看不到" />}
          </form.AppField>

          <form.Subscribe selector={(state) => state.errorMap.onSubmit}>
            {(error) => {
              if (!error) return null

              let message: string | undefined
              if (error instanceof Error) {
                message = error.message
              } else if (typeof error === 'string') {
                message = error
              } else if (typeof error === 'object' && 'form' in error) {
                message = (error as { form?: string }).form
              }

              return message ? <p className="text-sm text-destructive">{message}</p> : null
            }}
          </form.Subscribe>
          <form.SubmitButton className="self-end">保存</form.SubmitButton>
        </FieldGroup>
      </form.AppForm>
    </form>
  )
}
