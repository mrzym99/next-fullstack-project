# 06 · GitHub 登录（Auth.js / next-auth 5）

**目标**：点「用 GitHub 登录」→ 授权 → 回到站点显示头像和用户名 → 数据库里多出 `User` + `Account` 记录 → 能退出。

**前置**：第 5 章的 Prisma 已连上数据库。

> 包名还是 `next-auth`，但 v5 在文档里叫 **Auth.js**。网上搜到的 `getServerSession`、`authOptions` 全是 v4 写法，v5 用不了，注意别照抄。

## 步骤 1 · 建 GitHub OAuth App

GitHub → 右上角头像 → Settings → Developer settings → **OAuth Apps** → New OAuth App。

| 字段                       | 填什么                                          |
| -------------------------- | ----------------------------------------------- |
| Application name           | `full-stack-project-dev`（随便）                            |
| Homepage URL               | `http://localhost:3000`                          |
| Authorization callback URL | `http://localhost:3000/api/auth/callback/github` |

创建后拿 **Client ID**，点 **Generate a new client secret** 拿 secret（只显示一次）。

回调地址必须是 `/api/auth/callback/github`，**一个字符都不能改**，改错了 GitHub 会报 `redirect_uri_mismatch`。

## 步骤 2 · 装依赖

```bash
pnpm add next-auth@beta @auth/prisma-adapter
```

`next-auth@beta` 就是 v5（当前 5.0.0-beta.x）。不写 `@beta` 装到的是 v4，接口完全不同。

## 步骤 3 · 环境变量

```bash
# .env
AUTH_SECRET="随便一串 32 字节以上的随机字符串"
AUTH_GITHUB_ID="Ov23li..."
AUTH_GITHUB_SECRET="..."
```

生成 secret

```bash
pnpm dlx auth secret
```

v5 的约定：provider 叫 `github` 就自动读 `AUTH_GITHUB_ID` / `AUTH_GITHUB_SECRET`，不用在代码里写 `clientId: process.env.XXX`。旧版的 `NEXTAUTH_URL` 改叫 `AUTH_URL`（旧键只是兼容回退，新代码不要用）。

`.env.example` 里把这些键留空写上去，方便别人照着配。

## 步骤 4 · 认证需要的 4 张表

Auth.js 的 Prisma adapter 要求固定形状的表。加到 `prisma/schema.prisma`：

```prisma
enum Role {
  ADMIN
  USER
}

model User {
  id            String    @id @default(cuid())
  name          String?
  email         String    @unique
  emailVerified DateTime?
  image         String?
  role          Role      @default(USER)

  accounts Account[]
  sessions Session[]

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}

model Account {
  userId            String
  type              String
  provider          String
  providerAccountId String
  refresh_token     String?
  access_token      String?
  expires_at        Int?
  token_type        String?
  scope             String?
  id_token          String?
  session_state     String?

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  user User @relation(fields: [userId], references: [id], onDelete: Cascade)

  @@id([provider, providerAccountId])
  @@index([userId])
}

model Session {
  sessionToken String   @unique
  userId       String
  expires      DateTime
  user         User     @relation(fields: [userId], references: [id], onDelete: Cascade)

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@index([userId])
}

model VerificationToken {
  identifier String
  token      String
  expires    DateTime

  @@id([identifier, token])
}
```

说明：

- `Account` 的主键是 `@@id([provider, providerAccountId])`——同一个 GitHub 账号只对应一条，这是 adapter 的约定，不要改成自增 id。
- 用 `Session` 表 + JWT 策略都行。这一册用 **JWT 策略**（`session.strategy: "jwt"`）：cookie 里带签名 token，不在每次请求查库；`Session` 表暂时空着，留着以后要“强制下线”时切数据库策略。
- `Role` 现在只有 `USER` 会用到，`ADMIN` 留给第 10 章的后台管理。

跑迁移：

```bash
pnpm db:migrate --name add_auth
```

✅ `User`、`Account`、`Session`、`VerificationToken` 四张表出现。

**迁移后重新生成 client**（`migrate dev` 会自动做，确认一下）：

```bash
pnpm exec prisma generate
```

输出有 `✔ Generated Prisma Client` 即可。漏了这步，登录会报 `AdapterError: Cannot read properties of undefined (reading 'findUnique')`——`src/generated/prisma/models/` 里只有 `Post.ts`、没有 `Account.ts`，就是 client 没跟上 schema（不是表没建，那会报 `table does not exist`）。补跑 generate 再重启 dev server 就好。

## 步骤 5 · `src/server/auth.ts`

```ts
// src/server/auth.ts
import { PrismaAdapter } from "@auth/prisma-adapter";
import NextAuth from "next-auth";
import GitHub from "next-auth/providers/github";

import { prisma } from "@/server/db";

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  trustHost: true,
  providers: [GitHub],
  callbacks: {
    // jwt：登录那一刻把 id/role 写进 token（之后每次请求只有 token，没有 user）
    jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
      }
      return token;
    },
    // session：把 token 上的字段搬到页面能读的 session 上
    session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as "ADMIN" | "USER";
      }
      return session;
    },
  },
});
```

为什么要手动搬字段：JWT 策略下 `session` 里默认只有 `name/email/image`，**没有 id 和自定义字段**。不搬的话，后面写评论拿不到 `userId`。

为什么 `jwt` 回调里要 `if (user)`：登录时（`user` 存在）才写入；后续每次请求 `user` 是 undefined，直接透传已有的 token。

`signIn` / `signOut` 也从这里导出，全项目统一入口，别在别处直接 `import NextAuth`。

## 步骤 6 · 挂上路由

```ts
// src/app/api/auth/[...nextauth]/route.ts
import { handlers } from "@/server/auth";

export const { GET, POST } = handlers;
```

`/api/auth/signin`、`/api/auth/callback/github`、`/api/auth/session` 全部由这一个 catch-all 处理。你要写的是这个两行的文件，不是一个个接口。

## 步骤 7 · 告诉 TS `session.user.id` 存在

```ts
// src/types/next-auth.d.ts
import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: "ADMIN" | "USER";
    } & DefaultSession["user"];
  }

  // jwt 回调里的 user 参数是这个 User：不扩展它，`user.role` 过不了类型检查
  interface User {
    role: "ADMIN" | "USER";
  }
}
```

不加 `Session` 那段，`session.user.id` 会报 `Property 'id' does not exist`；不加 `User` 那段，步骤 5 的 `token.role = user.role` 直接编译失败——默认的 `User` 类型只有 `id/name/email/image`。

## 步骤 8 · 登录页

新建 `src/app/(site)/login/page.tsx`：

```tsx
// src/app/(site)/login/page.tsx
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { auth, signIn } from "@/server/auth";

export const metadata: Metadata = { title: "登录" };

export default async function LoginPage() {
  // 已登录就不用再看登录页
  if (await auth()) redirect("/");

  return (
    <div className="mx-auto flex max-w-sm flex-col gap-6 py-20 text-center">
      <div className="space-y-2">
        <h1 className="text-2xl font-semibold">登录</h1>
        <p className="text-sm text-muted-foreground">用 GitHub 账号登录，不需要另设密码。</p>
      </div>

      <form
        action={async () => {
          "use server";
          await signIn("github", { redirectTo: "/" });
        }}
      >
        <Button type="submit" className="w-full">
          用 GitHub 登录
        </Button>
      </form>
    </div>
  );
}
```

`action` 里是**内联 Server Action**：表单提交时在服务端调用 `signIn`，它返回一个重定向到 GitHub 的响应。`redirectTo` 是登录成功后回哪。

SiteHeader 页头加一个入口：

```tsx
// src/components/layout/SiteHeader.tsx
import Link from "next/link";

import { auth } from "@/server/auth";
import UserMenu from "./UserMenu";

export default async function SiteHeader() {
  const session = await auth();

  return (
    <header className="border-b">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between px-4">
        <Link href="/" className="font-semibold">
          full-stack-project
        </Link>
        <nav className="flex items-center gap-4 text-sm text-muted-foreground">
          <Link href="/about" className="hover:text-foreground">
            关于
          </Link>
          {session?.user ? (
            <UserMenu user={session.user} />
          ) : (
            <Link href="/login" className="hover:text-foreground">
              登录
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
```

注意 `SiteHeader` 从同步组件变成了 `async` 函数——它现在要 `await auth()`，读浏览器发来的 cookie，所以这个 layout 变成动态渲染。这是正常的：每个请求都要读 cookie，不能预渲染成静态 HTML。

退出按钮：

```tsx
// src/components/layout/UserMenu.tsx
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { signOut } from "@/server/auth";

export default function UserMenu({ user }: { user: { name?: string | null; image?: string | null } }) {
  return (
    <div className="flex items-center gap-3">
      <Avatar className="size-7">
        <AvatarImage src={user.image ?? undefined} alt={user.name ?? ""} />
        <AvatarFallback>{(user.name ?? "?").slice(0, 1)}</AvatarFallback>
      </Avatar>
      <span className="hidden text-foreground sm:inline">{user.name}</span>
      <form
        action={async () => {
          "use server";
          await signOut({ redirectTo: "/" });
        }}
      >
        <Button type="submit" variant="ghost" size="sm">
          退出
        </Button>
      </form>
    </div>
  );
}
```

`UserMenu` 里没有 `useState`，不需要 `"use client"`——两个表单都是 Server Action。

## 步骤 9 · 服务端鉴权工具

页面里到处写 `const session = await auth(); if (!session) redirect(...)` 会重复。抽一个：

```ts
// src/server/guard.ts
import { cache } from "react";

import { auth } from "@/server/auth";

// cache()：同一次请求里多处调用只跑一次 auth()
export const getSessionUser = cache(async () => {
  const session = await auth();
  return session?.user ?? null;
});

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) throw new Error("UNAUTHORIZED");
  return user;
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") throw new Error("FORBIDDEN");
  return user;
}
```

`requireUser` 现在抛裸错误就够了（会被 `error.tsx` 接住）；第 7 章会引入 `ApiError`，那时再换成带状态码的版本。

用法：

```tsx
// 任意 Server Component
const user = await getSessionUser();
```

## 步骤 10 · 验证

1. 首页右上角出现「登录」→ 点进去 → 点「用 GitHub 登录」。
2. 跳 GitHub 授权页 → Authorize → 回到首页，右上角出现头像和名字。
3. 查数据库：`pnpm db:studio` → `User` 表和 `Account` 表各多一行，`role` 是 `USER`，`Account.provider` 是 `github`。
4. 点「退出」→ 变回「登录」。
5. 已登录时访问 `/login` 会直接跳回首页。
6. 无痕窗口再登录一次 → 数据库里不会多出重复 `User`（email 相同会复用）。

## 常见报错

| 报错                                                              | 原因                                                       |
| ----------------------------------------------------------------- | ---------------------------------------------------------- |
| `redirect_uri_mismatch`（GitHub 页面）                             | 回调地址要**完全**等于 `http://localhost:3000/api/auth/callback/github`，注意 http/https、结尾斜杠 |
| `MissingSecret`                                                    | `.env` 里没有 `AUTH_SECRET`，或改完 `.env` 没重启 dev server |
| `UntrustedHost: Host must be trusted`                              | 部署在反向代理后面。加 `AUTH_TRUST_HOST=true`，或 `NextAuth({ trustHost: true })` |
| 点登录按钮报 `Configuration`                                        | `AUTH_GITHUB_ID`/`SECRET` 没读到（变量名拼错、`.env` 没重启） |
| `OAuthAccountNotLinked`                                            | 同 email 已存在但没绑定 GitHub。开发期直接清 `User` 表重登   |
| 登录成功但 `session.user.id` 是 undefined                          | 忘了 `jwt`/`session` 回调，或忘了 `src/types/next-auth.d.ts` |
| 私密邮箱用户登录失败                                                | GitHub 没返回可用邮箱。到 GitHub 设置里允许公开邮箱，或把 schema 的 `email` 改成可空 |

## ✅ 步骤 11 · 验收

- [ ] GitHub OAuth App 的回调地址是 `http://localhost:3000/api/auth/callback/github`
- [ ] `.env` 有 `AUTH_SECRET`、`AUTH_GITHUB_ID`、`AUTH_GITHUB_SECRET`
- [ ] 数据库有 `User`、`Account` 两张表且有数据
- [ ] 能登录、能看到头像、能退出
- [ ] 已登录访问 `/login` 自动跳首页
- [ ] 能说出 v5 和 v4 的三个区别（`auth()` 替代 `getServerSession`、没有 `authOptions`、`AUTH_*` 环境变量）
- [ ] 能说出为什么 JWT 策略下要手动把 `id` 写进 session

## 小结

1. GitHub 侧只配一个回调 URL，改一个字都登不上。
2. v5：`NextAuth({...})` 导出 `handlers/auth/signIn/signOut`，路由是 `[...nextauth]/route.ts` 两行。
3. adapter 的表结构固定，`Account` 的复合主键不要动。
4. JWT 策略下 `session.user` 只有基础字段，自定义字段必须在 callbacks 里搬。
5. 鉴权统一走 `src/server/guard.ts`，不要每个页面自己判断。