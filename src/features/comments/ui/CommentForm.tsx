// src/features/comments/ui/CommentForm.tsx
"use client";

import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { createCommentAction, type CommentState } from "../server/actions";

const initialState: CommentState = {};

export default function CommentForm({ slug }: { slug: string }) {
  const [state, formAction, pending] = useActionState(createCommentAction, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="slug" value={slug} />
      <Textarea
        name="content"
        rows={4}
        placeholder="说点什么…"
        aria-invalid={Boolean(state.fieldErrors?.content)}
      />
      {state.fieldErrors?.content ? (
        <p className="text-sm text-destructive">{state.fieldErrors.content}</p>
      ) : null}
      {state.error ? <p className="text-sm text-destructive">{state.error}</p> : null}
      {state.ok ? <p className="text-sm text-muted-foreground">已发布</p> : null}
      <Button type="submit" disabled={pending} className="self-end">
        {pending ? "发送中…" : "发表评论"}
      </Button>
    </form>
  );
}
