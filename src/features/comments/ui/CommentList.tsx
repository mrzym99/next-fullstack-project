// src/features/comments/ui/CommentList.tsx
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { CommentItem } from "../server/query";

export default function CommentList({ comments }: { comments: CommentItem[] }) {
  if (comments.length === 0) {
    return <p className="text-sm text-muted-foreground">还没有评论，来当第一个。</p>;
  }

  return (
    <ul className="flex flex-col gap-5">
      {comments.map((comment) => (
        <li key={comment.id} className="flex gap-3">
          <Avatar className="size-8 shrink-0">
            <AvatarImage src={comment.authorImage ?? undefined} alt={comment.authorName} />
            <AvatarFallback>{comment.authorName.slice(0, 1)}</AvatarFallback>
          </Avatar>
          <div className="space-y-1">
            <p className="text-sm font-medium">
              {comment.authorName}
              <span className="ml-2 text-xs font-normal text-muted-foreground">
                {new Date(comment.createdAt).toLocaleString("zh-CN")}
              </span>
            </p>
            <p className="whitespace-pre-wrap text-sm leading-6">{comment.content}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
