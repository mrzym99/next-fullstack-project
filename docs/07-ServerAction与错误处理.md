# 07 · Server Action、Server Component 与错误处理

**目标**：用 Server Component 读、用 Server Action 写，做出「登录后能在文章下留言」；并给 `/api/posts` 加上统一的状态码和错误处理。

**前置**：第 6 章能登录（`getSessionUser()` 可用）。

## 先分清四个角色

| 东西                   | 干什么                   | 谁调用                | 怎么报错                          |
| ---------------------- | ------------------------ | --------------------- | --------------------------------- |
| Server Component       | 读数据、拼 HTML          | 用户访问页面          | `throw` → error.tsx；`notFound()` → not-found.tsx |
| Client Component       | 交互（`useState`、表单） | 浏览器                | 自己显示 state                    |
| **Server Action**      | **写数据**（增删改）     | `<form action>` / 按钮 | 返回 `{ error }` 给 UI 显示        |
| `route.ts`             | 对外 HTTP 接口           | 外部脚本、第三方      | HTTP 状态码 + JSON                |

三条关键事实：

1. Server Action 编译后**就是一个 POST 接口**，谁都能调（包括伪造请求）。所以它必须自己鉴权、自己校验，不能假设“页面已经拦住了”。
2. 它放在哪里都行，只要文件顶部（或函数体第一行）有 `"use server"`；返回值和参数必须能序列化（`FormData`、普通对象、字符串都行，Class 不行）。
3. 页面内部的读写**不要**绕一圈调自己的 HTTP 接口。接口只留给外部。

## 步骤 1 · 加 Comment 表

```prisma
model Comment {
  id        String   @id @default(cuid())
  postId    String
  post      Post     @relation(fields: [postId], references: [id], onDelete: Cascade)
  userId    String
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  content   String
  createdAt DateTime @default(now())

  @@index([postId, createdAt])
}
```

同时在 `Post` 里加 `comments Comment[]`、`User` 里加 `comments Comment[]`（Prisma 要求双向关系字段）。

```bash
pnpm db:migrate --name add_comment
```

## 步骤 2 · 校验 schema（zod）

```bash
pnpm add zod
```

第一次校验：把 `FormData` 里不可控的字符串变成可信数据。

```ts
// src/features/comments/schema.ts
import { z } from "zod";

export const commentSchema = z.object({
  slug: z.string().min(1),
  content: z.string().trim().min(2, "至少 2 个字").max(500, "最多 500 字"),
});

export type CommentFieldErrors = Partial<Record<"slug" | "content", string>>;
```

`trim()` 在长度校验之前：`"  "`（两个空格）会被判成空。这是“看起来能过、实际是垃圾数据”的常见来源。

## 步骤 3 · Server Action

```ts
// src/features/comments/server/actions.ts
"use server";

import { revalidatePath } from "next/cache";

import { commentSchema, type CommentFieldErrors } from "@/features/comments/schema";
import { prisma } from "@/server/db";
import { getSessionUser } from "@/server/guard";

export type CommentState = {
  ok?: boolean;
  error?: string;
  fieldErrors?: CommentFieldErrors;
};

export async function createCommentAction(
  _prev: CommentState,
  formData: FormData,
): Promise<CommentState> {
  // 1. 鉴权：不信页面，自己查
  const user = await getSessionUser();
  if (!user) return { error: "请先登录" };

  // 2. 校验：只使用 safeParse 之后的数据
  const parsed = commentSchema.safeParse({
    slug: formData.get("slug"),
    content: formData.get("content"),
  });
  if (!parsed.success) {
    const fieldErrors: CommentFieldErrors = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0];
      if (key === "slug" || key === "content") fieldErrors[key] ??= issue.message;
    }
    return { fieldErrors };
  }

  // 3. 业务存在性：草稿不能被评论
  const post = await prisma.post.findFirst({
    where: { slug: parsed.data.slug, published: true },
    select: { id: true },
  });
  if (!post) return { error: "文章不存在" };

  // 4. 意外错误：记日志，给用户一句人话
  try {
    await prisma.comment.create({
      data: { postId: post.id, userId: user.id, content: parsed.data.content },
    });
  } catch (error) {
    console.error("[createComment]", error);
    return { error: "发送失败，请稍后再试" };
  }

  // 5. 让缓存里的这一页失效，页面立刻能读到新评论
  revalidatePath(`/posts/${parsed.data.slug}`);
  return { ok: true };
}
```

四个刻意的设计：

- 返回**值**而不是抛异常：抛异常在生产环境会被 Next 抹掉信息（只剩 “An error occurred in the Server Components render”），用户看不到原因，代码里也没法区分“要提示”和“要炸”。
- `userId` 来自 session，不来自表单。表单里放 `hidden` 的 userId 等于让用户可以给任何人留言。
- `redirect()` / `notFound()` 靠抛特殊错误工作，绝不能放 `try` 里被 catch 吞掉。`revalidatePath` 本身不抛（在 action 里只是登记要失效的路径），但也写在 `try` 外，语义更清楚。
- 日志打的是完整 error，返回给用户的是一句固定文案——不要把 `error.message` 直接漏给前端（可能含表名、SQL）。

## 步骤 4 · 表单（Client Component）

```tsx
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
```

- `useActionState` 来自 `react`（React 19），不是 `react-dom`。签名是 `(action, initialState)`，返回 `[state, formAction, isPending]`。
- 有 `isPending` 就不用再单独抽 `useFormStatus` 的提交按钮。
- 这个文件必须 `"use client"`：它用 hook。而它 import 的 action 是服务端的，Next 自动把调用转成一次 POST。

## 步骤 5 · 列表 + 接到页面

```ts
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
```

```tsx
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
```

接到文章详情页。注意 Server Component 和 Client Component 混着用：页面本身是服务端的，`await` 拿数据；只有表单是客户端组件。

```tsx
// src/app/(site)/posts/[slug]/page.tsx（在正文后追加）
import { getCommentsBySlug } from "@/features/comments/server/query";
import CommentForm from "@/features/comments/ui/CommentForm";
import CommentList from "@/features/comments/ui/CommentList";
import { getSessionUser } from "@/server/guard";

// …原有 post 查询与正文不变…

const [comments, user] = await Promise.all([getCommentsBySlug(slug), getSessionUser()]);

return (
  <article className="mx-auto max-w-2xl">
    {/* …标题、日期、正文… */}

    <section className="mt-14 flex flex-col gap-6 border-t pt-8">
      <h2 className="text-lg font-semibold">评论</h2>
      {user ? <CommentForm slug={slug} /> : <p className="text-sm text-muted-foreground">登录后可以留言。</p>}
      <CommentList comments={comments} />
    </section>
  </article>
);
```

`Promise.all` 让两个查询并行，别一条一条 `await`（每条都要等一个来回）。

## 步骤 6 · 错误分三层，别一把抓

| 情况                                     | 处理方式                                    | 用户看到             |
| ---------------------------------------- | ------------------------------------------- | -------------------- |
| 预期内、要提示（未登录、字数不够、冲突） | **返回** `{ error }` / `{ fieldErrors }`     | 具体文案             |
| 意外（数据库挂了、代码 bug）             | **抛**，交给最近 `error.tsx`                | 通用错误页 + "重试"  |
| 对外 HTTP 接口                           | 捕获后转 **状态码 + JSON**                  | `{ error: "文案" }`  |

判断标准：**这句话能不能直接给用户看？** 能 → 返回值。不能 → 抛 + 记日志。

### 统一的错误类型

```ts
// src/server/errors.ts
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

export const Errors = {
  unauthorized: (message = "请先登录") => new ApiError(401, message),
  forbidden: (message = "没有权限") => new ApiError(403, message),
  notFound: (message = "找不到资源") => new ApiError(404, message),
  conflict: (message = "数据冲突") => new ApiError(409, message),
  tooMany: (message = "操作太频繁，请稍后再试") => new ApiError(429, message),
};

// 给 Server Action 用：ApiError 的 message 可以给用户看，其它一律兜底
export function toActionMessage(error: unknown, fallback = "操作失败，请稍后再试") {
  return error instanceof ApiError ? error.message : fallback;
}
```

兑现第 6 章的预告：把 `guard.ts` 里的裸 Error 换成带状态码的版本（顶部补 `import { Errors } from "@/server/errors";`）：

```ts
// src/server/guard.ts（只改两处 throw）
export async function requireUser() {
  const user = await getSessionUser();
  if (!user) throw Errors.unauthorized();
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw Errors.forbidden();
  return user;
}
```

### 对外接口：一个包装函数

```ts
// src/server/api.ts
import { NextResponse } from "next/server";

import { ApiError } from "@/server/errors";

export async function handle<T>(fn: () => Promise<T>): Promise<NextResponse> {
  try {
    return NextResponse.json({ data: await fn() });
  } catch (error) {
    if (error instanceof ApiError) {
      return NextResponse.json({ error: error.message }, { status: error.status });
    }
    console.error("[api]", error);
    return NextResponse.json({ error: "服务器内部错误" }, { status: 500 });
  }
}
```

把接口改成用它：

```ts
// src/app/api/posts/route.ts
import { handle } from "@/server/api";
import { getPosts } from "@/features/posts/server/query";

export async function GET() {
  return handle(async () => getPosts());
}
```

现在任何 `Errors.notFound()` 都会被翻译成 404 + JSON，意外错误是 500，日志里有原件。

再加一个写接口，示范 400（校验）和 401（鉴权）：

```ts
// src/app/api/posts/[slug]/comments/route.ts
import { NextResponse } from "next/server";

import { handle } from "@/server/api";
import { commentSchema } from "@/features/comments/schema";
import { prisma } from "@/server/db";
import { ApiError, Errors } from "@/server/errors";
import { getSessionUser } from "@/server/guard";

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
```

`request.json()` 遇到空 body 会抛，加 `.catch(() => null)` 才能自己回 400 而不是 500。

## 步骤 7 · 安全清单

写每一个 Server Action / 接口前过一遍：

- [ ] 自己 `await getSessionUser()`，不依赖“页面已经登录了”
- [ ] 所有输入走 `safeParse`，只用 `parsed.data`
- [ ] 归属字段（`userId`、`postId`）从 session / 数据库查，不从表单收
- [ ] 越权检查：要改的记录 `where` 里带上 `userId`，或者先查出来比对
- [ ] 返回给前端的文案里没有 `error.message`、SQL、表名
- [ ] `revalidatePath` / `redirect` 不在 `try` 里
- [ ] 有频率限制（第 8 章提一句，真实项目要加）

## ✅ 步骤 8 · 验收

- [ ] 未登录进详情页 → 显示「登录后可以留言」，没有表单
- [ ] 登录后提交两个空格 → 提示「至少 2 个字」
- [ ] 正常提交 → 页面立即出现评论（不用手动刷新）
- [ ] 数据库 `Comment` 表多一行，`userId` 是当前用户
- [ ] 退出登录后，直接 POST 接口拿不到成功响应：`node -e "fetch('http://localhost:3000/api/posts/nope/comments',{method:'POST',headers:{'content-type':'application/json'},body:'{}'}).then(r=>console.log(r.status))"` → 输出 `401`（没登录先拦）或 `400`
- [ ] 浏览器打开 `http://localhost:3000/api/posts`，返回结构是 `{ "data": [...] }`

## 常见错误

| 现象                                                        | 原因                                                              |
| ----------------------------------------------------------- | ----------------------------------------------------------------- |
| `Error: Functions cannot be passed directly to Client Components` | 把服务端函数当 prop 传给了 Client Component。用 `<form action={action}>` 传 |
| `useActionState` 是 undefined                                | 从 `react-dom` 引入了。React 19 里它在 `react`                    |
| action 改了数据但页面没变                                      | 少了 `revalidatePath` / `revalidateTag`                            |
| 提交后一直 pending                                           | action 里有永不返回的 `await`（抛异常不会 pending，而是整页走 `error.tsx`） |
| 生产环境错误页没有文案                                         | 预期错误必须**返回**，不能 `throw`                                 |
| `Only plain objects can be passed`                           | 返回值里有 `Date` / `Prisma.Decimal` 等非普通对象                  |

## 小结

1. 读用 Server Component，写用 Server Action，对外才用 `route.ts`。
2. Server Action 就是公开接口：自己鉴权、自己校验、只用校验后的数据。
3. 预期错误返回 `{ error }`，意外错误抛 + 记日志；HTTP 接口统一 `handle()`。
4. `revalidatePath` 用来让写入立刻反映到页面。
5. Client Component 只包住真正需要交互的那一小块。