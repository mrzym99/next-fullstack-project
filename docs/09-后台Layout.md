# 09 · 后台 Layout

**目标**：搭出完整的后台外壳——左侧可折叠菜单、当前页高亮、移动端抽屉、顶栏主题切换（深色/浅色）、底部用户信息和退出。登录就能进，不区分角色。

**前置**：第 6 章的 `getSessionUser` 和 `signOut`、`/login` 页。第 7 章有了 Server/Client 分层概念。

这一章搭出完整的后台 Layout：**登录守卫（Server）+ 外壳（Client）+ 菜单 + 主题 + 退出**。守卫只认是否登录，不区分管理员——第 10 章的页面和 Server Action 里才做角色判定。

## 步骤 1 · 装依赖

```bash
pnpm dlx shadcn@latest add sidebar collapsible
pnpm add next-themes
```

`sidebar` 不是一个组件，是一族（`Sidebar`、`SidebarProvider`、`SidebarMenu`、`SidebarTrigger`…二十多个），外加：

- 依赖组件自动带上：`sheet`（移动端抽屉）、`tooltip`（折叠成图标时的提示）、`separator`、`skeleton`、`input`、`button`
- 一个 hook：`src/hooks/use-mobile.ts`（判断视口宽度，决定走抽屉还是固定栏）
- `globals.css` 里自动写入 `--sidebar-*` 一组主题变量

折叠状态存 cookie（`sidebar_state`，7 天），刷新不丢；这些都不用自己写。

`next-themes` 管深色模式：往 `<html>` 上加/摘 `class="dark"`，选择存 localStorage，跟随系统。第 2 章的 `.dark` CSS 变量早就备好了，现在只是缺一个拨开关的人。

> 本册第 2 章选的是 **Base UI** 变体：组件把「把自己渲染成别的元素」的 prop 叫 **`render`**，不是网上多数教程里的 `asChild`。抄 Radix 版代码时看到 `asChild` 一律换成 `render={<元素 />}`。

## 步骤 2 · 主题：Provider + 切换按钮

```tsx
// src/components/layout/ThemeProvider.tsx
"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";

export default function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="system" enableSystem disableTransitionOnChange>
      {children}
    </NextThemesProvider>
  );
}
```

- `attribute="class"`：用 `.dark` 类切换，正好对上第 2 章的 CSS 变量。
- `defaultTheme="system" enableSystem`：默认跟随操作系统。
- `disableTransitionOnChange`：切换瞬间关掉过渡动画，否则整页颜色渐变半秒，很晃眼。

挂到**根布局**（不是 admin layout）——主题是全站的，前台以后也能用同一个按钮：

```tsx
// src/app/layout.tsx
import type { Metadata } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";

import ThemeProvider from "@/components/layout/ThemeProvider";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "full-stack-project", template: "%s · full-stack-project" },
  description: "一个用来练手的 Next.js 站点。",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
```

`suppressHydrationWarning` 必须加在 `<html>` 上：next-themes 会在 React 水合**之前**用一段内联脚本把主题类写上去（不然深色用户先看到白屏闪一下），服务端 HTML 和客户端首帧的 class 必然不一致，这个属性告诉 React「这一处的差异是故意的」。只豁免这一个元素，不影响别处的水合检查。

切换按钮：

```tsx
// src/components/layout/ThemeToggle.tsx
"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";

export default function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label="切换主题"
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      {/* 用 CSS 决定显示哪个图标，不用等 mounted，也没有水合不一致 */}
      <Sun className="hidden dark:block" />
      <Moon className="dark:hidden" />
    </Button>
  );
}
```

两个点：

- `resolvedTheme` 是**实际生效**的主题（`system` 会被解析成 `light`/`dark`），判断当前状态用它，别用 `theme`。
- 很多教程在这里写 `mounted` state + `useEffect` 来防水合不一致。不需要：图标用 `hidden dark:block` / `dark:hidden` 交给 CSS，类名在水合前就已经对了，服务端客户端渲染结果一致。

## 步骤 3 · 退出用的 Server Action

侧边栏底部要放「退出」按钮，而侧边栏是 `"use client"` 组件（下一步的高亮要靠 `usePathname`）。第 6 章导出的 `signOut` 不能直接被它 import——`@/server/auth` 里有 `PrismaAdapter(prisma)`，那是 Node-only 的代码，一旦进了客户端包，浏览器端就会去找 `dns`、`net` 这些 Node 模块，编译直接失败：

```txt
Error: Module not found: Can't resolve 'dns'
```

中间加一层 Server Action 就断开了：文件顶上写 `"use server"`，里面 import `signOut`，对外只导出一个函数。客户端组件 import 这个文件时，拿到的不是真函数，而是一段「向服务器发请求」的桩代码，`pg`、`PrismaAdapter` 全都留在服务端。

```tsx
// src/features/auth/server/actions.ts
"use server";

import { signOut } from "@/server/auth";

// 客户端组件里的「退出」按钮要用它：
// @/server/auth 里有 PrismaAdapter（Node-only），不能被 "use client" 的文件直接 import
export async function signOutAction() {
  await signOut({ redirectTo: "/" });
}
```

`src/features/auth/` 这个目录还不存在，`mkdir -p src/features/auth/server` 建出来即可。它和第 7 章的 `src/features/comments/server/actions.ts` 是同一个套路：**feature 目录 = 这块业务的数据 + Server Action**。

> 第 6 章前台的「退出」是在 Server Component 里写的（`<form action={async () => { "use server"; … }}>`）。那种内联写法只能用在 Server Component 里；客户端组件必须走独立文件这一条路。

## 步骤 4 · 菜单数据 + 侧边栏组件

菜单就是一个数组，渲染和高亮都围着它转：

```tsx
// src/components/layout/AdminSidebar.tsx
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronRight, FileText, House, LogOut, SwatchBook, type LucideIcon } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";
import { signOutAction } from "@/features/auth/server/actions";

export type ShellUser = { name: string | null; email: string | null; image: string | null };

type Menu = {
  title: string;
  href: string;
  icon?: LucideIcon;
  children?: { title: string; href: string }[];
};

const items: Menu[] = [
  {
    title: "内容",
    href: "/admin/posts",
    icon: FileText,
    children: [
      { title: "文章", href: "/admin/posts" },
      { title: "写文章", href: "/admin/posts/new" },
    ],
  },
  { title: "回前台", href: "/", icon: House },
];

export default function AdminSidebar({ user }: { user: ShellUser }) {
  const pathname = usePathname();
  const name = user.name ?? user.email ?? "管理员";

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname === href || pathname.startsWith(href + "/");
  }

  function isGroupActive(item: Menu) {
    return isActive(item.href) || Boolean(item.children?.some((child) => isActive(child.href)));
  }

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" tooltip="后台管理" render={<Link href="/admin/posts" />}>
              <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 shrink-0 items-center justify-center rounded-lg">
                <SwatchBook className="size-4" />
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">full-stack-project</span>
                <span className="truncate text-xs text-sidebar-foreground/70">后台管理</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarMenu>
            {items.map((item) =>
              item.children ? (
                <Collapsible
                  // key 带上激活状态：从别的菜单跳进本组时重挂载，自动展开
                  key={`${item.href}-${isGroupActive(item)}`}
                  defaultOpen={isGroupActive(item)}
                  className="group/collapsible"
                  render={<SidebarMenuItem />}
                >
                  <CollapsibleTrigger
                    className="w-full"
                    render={
                      <SidebarMenuButton tooltip={item.title} isActive={isGroupActive(item)}>
                        {item.icon ? <item.icon /> : null}
                        <span>{item.title}</span>
                        <ChevronRight className="ml-auto size-4 shrink-0 transition-transform duration-200 group-data-[open]/collapsible:rotate-90" />
                      </SidebarMenuButton>
                    }
                  />
                  <CollapsibleContent>
                    <SidebarMenuSub>
                      {item.children.map((child) => (
                        <SidebarMenuSubItem key={child.href}>
                          <SidebarMenuSubButton render={<Link href={child.href} />} isActive={isActive(child.href)}>
                            {child.title}
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      ))}
                    </SidebarMenuSub>
                  </CollapsibleContent>
                </Collapsible>
              ) : (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    tooltip={item.title}
                    isActive={isActive(item.href)}
                    render={<Link href={item.href} />}
                  >
                    {item.icon ? <item.icon /> : null}
                    <span>{item.title}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ),
            )}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <div className="flex items-center gap-2 px-2 py-1.5">
              <Avatar className="size-8 shrink-0 rounded-lg">
                <AvatarImage src={user.image ?? undefined} alt={name} />
                <AvatarFallback className="rounded-lg">{name.slice(0, 1).toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="grid flex-1 text-left text-sm leading-tight group-data-[collapsible=icon]:hidden">
                <span className="truncate font-semibold">{name}</span>
                <span className="truncate text-xs text-muted-foreground">{user.email}</span>
              </div>
              <Button
                variant="ghost"
                size="icon"
                title="退出"
                className="group-data-[collapsible=icon]:hidden"
                onClick={signOutAction}
              >
                <LogOut />
              </Button>
            </div>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
```

四个值得停下来看的点：

- **`"use client"` 是必须的**：`usePathname` 要在客户端跟着路由变，高亮才会动。但**守卫不进来**——谁能看后台仍然由步骤 6 的 Server Layout 判定，客户端组件只负责画。
- **高亮规则**：精确相等，或 `pathname` 以 `href + "/"` 开头（所以编辑页 `/admin/posts/<id>/edit` 也会点亮「文章」）。`"/"` 要单独精确匹配，否则所有路径都 `startsWith("/")`，「回前台」永远亮着。
- **退出**：调的是步骤 3 那个 `signOutAction`。在客户端事件里调 Server Action，浏览器只是发一个 POST，真正干活的是服务端：NextAuth 清掉 session cookie，然后按 `redirectTo` 跳回首页。不用自己包 form，也不用 `useRouter().push`。登录入口不在后台里——没登录的人根本进不来（步骤 6 直接送去 `/login`）。
- **`group-data-[collapsible=icon]:hidden`**：折叠成图标条时把文字和退出按钮藏掉，只留头像。这是 Sidebar 组件在父级挂的 data 属性，白拿的。

## 步骤 5 · 外壳：SidebarProvider + 顶栏 + 内容区

```tsx
// src/components/layout/AdminShell.tsx
"use client";

import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";

import AdminSidebar, { type ShellUser } from "./AdminSidebar";
import ThemeToggle from "./ThemeToggle";

export default function AdminShell({ children, user }: { children: React.ReactNode; user: ShellUser }) {
  return (
    <SidebarProvider>
      <AdminSidebar user={user} />
      <SidebarInset className="h-svh overflow-hidden">
        <header className="flex h-12 shrink-0 items-center justify-between border-b px-3">
          <SidebarTrigger />
          <ThemeToggle />
        </header>
        <div className="flex-1 overflow-auto p-4 md:p-6">
          <div className="mx-auto w-full max-w-4xl">{children}</div>
        </div>
      </SidebarInset>
    </SidebarProvider>
  );
}
```

- `SidebarProvider` 管开合状态（含 cookie 读写），必须包住 Sidebar 和内容区。
- `SidebarInset` 是内容列；`h-svh overflow-hidden` + 内层 `overflow-auto` = **侧边栏和顶栏固定，只有内容滚动**，后台的标准手感。
- `SidebarTrigger` 就是那个折叠按钮：桌面折叠成图标条，移动端（`use-mobile` 判定）打开 Sheet 抽屉。一个按钮两种行为，组件内部处理好了。
- 顶栏右侧放 `ThemeToggle`。以后要加通知、搜索，也往这个 header 里塞。

## 步骤 6 · 新建 admin/layout.tsx

目录还不存在，先在编辑器里新建 `src/app/admin/`：

守卫留在 Server Layout，画壳交给 Client 组件——这是第 3 章「Server 拼装、Client 交互」的又一次应用：

```tsx
// src/app/admin/layout.tsx
import { redirect } from "next/navigation";

import AdminShell from "@/components/layout/AdminShell";
import { getSessionUser } from "@/server/guard";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");

  return (
    <AdminShell user={{ name: user.name ?? null, email: user.email ?? null, image: user.image ?? null }}>
      {children}
    </AdminShell>
  );
}
```

拦截后跳 `/login` 而不是 `/`——来后台的人大概率是想登录，直接送到登录页（第 6 章写过：已登录访问 `/login` 会自动跳回首页，所以已登录的用户不会卡在登录页）。

当前 `/admin/posts` 还没页面，所以 `/admin` 自己得有个能打开的页面，不然点侧边栏的「后台管理」会撞上 404。先放一个占位页，本章只需要用它验证外壳、菜单和主题；第 10 章文章列表页建好后，会把这个文件整个换成一行 `redirect("/admin/posts")`：

```tsx
// src/app/admin/page.tsx
export default function AdminPage() {
  return (
    <div className="flex flex-col items-center justify-center gap-4">
      <h1 className="text-2xl font-bold">Admin Page</h1>
      <p>欢迎来到管理员页面！</p>
    </div>
  );
}
```

## ✅ 步骤 7 · 验收

- [ ] 登录后访问 `/admin` → 看到「Admin Page 欢迎来到管理员页面！」占位页，左侧有菜单、顶栏有主题按钮
- [ ] 未登录访问 `/admin` → 被送到 `/login`；登录后回到首页，再访问 `/admin` 就能进
- [ ] 点「内容」→ 子菜单展开，「文章」「写文章」可点；点「回前台」→ 跳回首页
- [ ] 点顶栏折叠按钮 → 收成图标条，悬停图标出 tooltip；**刷新页面折叠状态还在**（cookie）
- [ ] 点顶栏月亮/太阳 → 整站深浅色切换，**刷新后选择还在**（localStorage），前台首页也跟着变
- [ ] 浏览器窗口拉窄（或手机访问）→ 侧边栏消失，折叠按钮变成打开抽屉
- [ ] 底部显示你的 GitHub 头像和名字，点退出 → 回前台；退出状态直接访问 `/admin` → 被送到 `/login`
- [ ] 内容很长时只有右侧内容区滚动，菜单不动

## 常见问题

| 现象                                                                                                                  | 原因                                                                                                                |
| --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `asChild` 报错 / 链接渲染成嵌套按钮                                                                                   | 抄了 Radix 版教程。Base UI 变体用 `render={<Link … />}`                                                             |
| 侧边栏没样式 / 颜色不对                                                                                               | `globals.css` 缺 `--sidebar-*` 变量，重跑 `pnpm dlx shadcn@latest add sidebar`                                      |
| 高亮不随路由变                                                                                                        | 菜单组件忘了 `"use client"`，`usePathname` 拿不到客户端路由                                                         |
| 折叠刷新后复位                                                                                                        | 自己实现的开合状态。用组件自带的 `SidebarProvider`，它写 cookie                                                     |
| 点主题按钮没反应                                                                                                      | `ThemeProvider` 没包住这棵子树，或 `attribute` 不是 `"class"`                                                       |
| 深色刷新先闪一下白                                                                                                    | 根布局 `<html>` 少了 `suppressHydrationWarning`，或 Provider 没挂在根布局                                           |
| 控制台水合警告指向 `<html>`                                                                                           | 同上，`suppressHydrationWarning` 加在 `<html>` 上                                                                   |
| 编译报 `Module not found: Can't resolve 'dns'`，Import trace 里出现 `pg` → `@prisma/adapter-pg` → `db.ts` → `auth.ts` | `"use client"` 文件直接 import 了 `@/server/auth`。按步骤 3 走 `"use server"` 的 Server Action                      |
| 一个页面编译报错，结果**所有**页面都 500                                                                              | dev 模式下编译错误是全局的：Next 会把同一个编译错误页返回给任何路由。别去怀疑其它页面，把报错的那个 import 修掉就好 |
| 点退出没反应，控制台报 action 相关错误                                                                                | Server Action 文件漏了 `"use server"`；或者把它写在了 `"use client"` 文件里                                         |

## 小结

1. 后台 Layout = Server Layout 守卫 + Client Shell 画皮，只查是否登录，不区分角色；第 10 章再做角色判定。
2. 客户端组件要用服务端能力，就套一层 `"use server"` 文件：`signOut` 带着 `PrismaAdapter`，直接 import 会把 `pg` 拖进浏览器包，编译报 `Can't resolve 'dns'`。
3. 菜单是数据（`items` 数组），加页面 = 加一项；高亮靠 `usePathname` 前缀匹配。
4. shadcn Sidebar 白送：图标折叠、tooltip、移动端抽屉、cookie 记忆，别手写。
5. 主题用 next-themes：Provider 挂根布局、`attribute="class"` 对上第 2 章的 `.dark` 变量、`<html>` 加 `suppressHydrationWarning`；图标用 CSS 切换，不用 mounted state。
6. Base UI 变体的组合 prop 是 `render`，不是 `asChild`。
7. 固定侧栏 + 滚动内容：外层 `h-svh overflow-hidden`，内层 `overflow-auto`。